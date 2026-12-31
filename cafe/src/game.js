/* game.js — 《巷口茶餐厅》核心玩法 + 全部界面（代理C） */
(function () {
  'use strict';
  var D = window.GAME_DATA;
  var app = document.getElementById('app');
  if (!app) return;
  if (!D) { app.innerHTML = '<p style="padding:24px">游戏数据未加载。</p>'; return; }

  // ================================================================
  // 数据与常量
  // ================================================================
  var C = D.config || {};
  var RECIPES = D.recipes || [];
  var CUSTOMERS = D.customers || [];
  var STAFF = D.staff || [];
  var EQUIP = D.equipment || [];
  var UPGRADES = D.upgrades || [];
  var EVENTS = D.events || [];
  var ACHS = D.achievements || [];
  var GOALS = D.dailyGoals || [];
  var REPSTARS = C.repStars || [0, 60, 180, 400, 800, 1500];
  var MASTERY = C.mastery || [0, 5, 15, 40, 100];
  var TITLES = C.titles || [{ stars: 0, name: '路边摊' }];
  var DAYLEN = C.dayLength || 150;
  var DELIV = Object.assign({ unlockStars: 2, unlockCost: 1200, platformFee: 0.15, baseInterval: 22, deadline: [70, 100], priceMul: 1.15 }, C.delivery || {});
  var SAVE_KEY = 'hk_diner_save_v1';
  var MUTE_KEY = 'hk_diner_mute';
  var CITIES = (D.cities && D.cities.length) ? D.cities : [{ id: 'hk', name: '香港·巷口', short: '香港', icon: '🏙️', priceMul: 1, spawnMul: 1, rentMul: 1, cost: 0, needBranches: 0 }];
  var BRANCH = Object.assign({ needStars: 4, managerCost: 8000, incomeShare: 0.55, managerLevels: [{ cost: 0, share: 0.55 }] }, C.branch || {});
  var CHAIN = Object.assign({ branches: 5, capitalStars: 5 }, C.chainGoal || {});
  var PLATFORMS = (DELIV.platforms && DELIV.platforms.length) ? DELIV.platforms : [{ id: 'p1', name: '外卖平台', icon: '🛵', cost: 0, stars: 0, rate: 1, fee: DELIV.platformFee }];
  var PACK_STEP = { type: 'sequence', label: '打包外卖', items: ['🥡', '🥢', '🧻', '🛍️'] };

  function mapBy(arr) { var m = {}; arr.forEach(function (x) { m[x.id] = x; }); return m; }
  var REC = mapBy(RECIPES), CUST = mapBy(CUSTOMERS), STAFF_BY_ID = mapBy(STAFF), EQ = mapBy(EQUIP), EVT = mapBy(EVENTS), CITY = mapBy(CITIES), PLAT = mapBy(PLATFORMS);
  var isDrink = function (r) { return r && r.kind === 'drink'; };
  var ROLE_NAME = { waiter: '服务员', chef: '厨师', barista: '饮品师', cashier: '收银员', packer: '打包员' };
  var GOAL_ICON = { earn: '💰', serve: '👥', perfect: '✨', noangry: '😊', delivery: '🛵' };

  // ================================================================
  // 小工具
  // ================================================================
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var rint = function (a, b) { return Math.floor(rnd(a, b + 1)); };
  var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var num = function (v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; };
  function wpick(arr, wf) {
    var tot = 0; arr.forEach(function (x) { tot += Math.max(0, wf(x)); });
    if (tot <= 0) return pick(arr);
    var r = Math.random() * tot;
    for (var i = 0; i < arr.length; i++) { r -= Math.max(0, wf(arr[i])); if (r <= 0) return arr[i]; }
    return arr[arr.length - 1];
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function money(n) { n = Math.round(n); return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US'); }
  function signed(n, pre) { n = Math.round(n); if (n === 0) return (pre || '') + '0'; return (n > 0 ? '+' : '−') + (pre || '') + Math.abs(n).toLocaleString('en-US'); }
  var pct = function (v) { return Math.round(v * 100) + '%'; };
  function fmtT(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  var pad3 = function (n) { return String(n).padStart(3, '0'); };
  function mul(v) { return '×' + (Math.round(v * 100) / 100); }

  var MG = function () { return window.Minigames; };
  function person(seed, type, mood, size) {
    try { if (window.Art && window.Art.person) return window.Art.person({ seed: seed, type: type, mood: mood || 'neutral', size: size || 40 }); } catch (e) { }
    return '';
  }
  function gradeOf(s) { try { if (MG() && MG().grade) return MG().grade(s); } catch (e) { } return s >= 0.9 ? 'S' : s >= 0.75 ? 'A' : s >= 0.55 ? 'B' : 'C'; }
  function describe(step) { try { if (MG() && MG().describe) return MG().describe(step); } catch (e) { } return (step.label || step.type || ''); }
  // 图标：全部按钮、气泡、页签用同一套画法（art.js 的 Art.icon）
  function ic(name, size, cls) { try { if (window.Art && window.Art.icon) return window.Art.icon(name, size, cls) || ''; } catch (e) { } return ''; }
  var LOCK = ic('lock') || '🔒 ';
  var RM = (function () { try { return window.matchMedia('(prefers-reduced-motion: reduce)'); } catch (e) { return null; } })();
  function rm() { return !!(RM && RM.matches); }

  // ================================================================
  // 存档
  // ================================================================
  var save = null;
  function starsOf(rep) { var s = 0; for (var i = 0; i < REPSTARS.length; i++) if (rep >= REPSTARS[i]) s = i; return s; }
  function stars() { return save ? starsOf(save.rep) : 0; }
  var MAXSTARS = REPSTARS.length - 1;
  function repProgress(rep) {
    var s = starsOf(rep); if (s >= MAXSTARS) return 1;
    return clamp((rep - REPSTARS[s]) / (REPSTARS[s + 1] - REPSTARS[s]), 0, 1);
  }
  function titleOf(s) { var t = TITLES[0] ? TITLES[0].name : ''; TITLES.forEach(function (x) { if (s >= x.stars) t = x.name; }); return t; }
  function starStr(s) { return '★'.repeat(s) + '☆'.repeat(Math.max(0, MAXSTARS - s)); }
  // 画出来的星（界面上用）；starStr 是纯文字（存档摘要里用）
  function starsInner(s) { var h = ''; for (var i = 0; i < MAXSTARS; i++) h += ic(i < s ? 'star' : 'star-off'); return h || starStr(s); }
  function starsHtml(s, cls) { return '<span class="hk-starrow ' + (cls || '') + '" role="img" aria-label="' + s + ' 星">' + starsInner(s) + '</span>'; }

  function defaultMenu(unlocked, slots) {
    var foods = unlocked.filter(function (id) { return !isDrink(REC[id]); });
    var drinks = unlocked.filter(function (id) { return isDrink(REC[id]); });
    var m = [], fi = 0, di = 0;
    while (m.length < slots && (fi < foods.length || di < drinks.length)) {
      if (fi < foods.length && (m.length % 2 === 0 || di >= drinks.length)) m.push(foods[fi++]);
      else if (di < drinks.length) m.push(drinks[di++]);
    }
    return m;
  }
  function newSave() {
    var unlocked = RECIPES.filter(function (r) { return !r.research; }).map(function (r) { return r.id; });
    if (!unlocked.some(function (id) { return !isDrink(REC[id]); })) {
      var f = RECIPES.filter(function (r) { return !isDrink(r); }).sort(function (a, b) { return (a.research ? a.research.cost : 0) - (b.research ? b.research.cost : 0); })[0];
      if (f) unlocked.push(f.id);
    }
    return {
      v: 1, day: 1, money: num(C.startMoney, 300), rep: 0,
      unlocked: unlocked, menu: defaultMenu(unlocked, C.startMenuSlots || 4),
      equipment: [], upgrades: {}, staff: [], mastery: {},
      stats: { earned: 0, served: 0, perfect: 0, days: 0, delivered: 0, angry: 0 },
      achievements: [], delivery: false,
      dstats: { orders: 0, delivered: 0, late: 0, income: 0 },
      nextUid: 1, today: null, phase: 'morning',
      city: CITIES[0].id, branches: [], storeDay: 1, platforms: [], recent: [], won: false, curMgr: null, rival: null
    };
  }
  function sanitize(o) {
    var d = newSave();
    if (!o || typeof o !== 'object') return null;
    var s = Object.assign(d, o);
    s.stats = Object.assign(newSave().stats, o.stats || {});
    s.dstats = Object.assign(newSave().dstats, o.dstats || {});
    s.unlocked = (s.unlocked || []).filter(function (id) { return REC[id]; });
    newSave().unlocked.forEach(function (id) { if (s.unlocked.indexOf(id) < 0) s.unlocked.push(id); });
    s.menu = (s.menu || []).filter(function (id) { return REC[id] && s.unlocked.indexOf(id) >= 0; });
    s.equipment = (s.equipment || []).filter(function (id) { return EQ[id]; });
    s.upgrades = s.upgrades || {};
    Object.keys(s.upgrades).forEach(function (k) { var u = UPGRADES.filter(function (x) { return x.id === k; })[0]; if (!u) delete s.upgrades[k]; else s.upgrades[k] = clamp(s.upgrades[k] | 0, 0, u.levels.length); });
    s.staff = (s.staff || []).filter(function (x) { return x && STAFF_BY_ID[x.typeId]; });
    s.staff.forEach(function (x) { x.level = clamp(x.level | 0, 0, STAFF_BY_ID[x.typeId].levels.length - 1); });
    s.mastery = s.mastery || {};
    if (!CITY[s.city]) s.city = CITIES[0].id;
    s.branches = (s.branches || []).filter(function (b) { return b && CITY[b.city]; });
    s.branches.forEach(function (b) { if (b.manager === undefined) { b.manager = newManager(); b.manager.skill = 1; b.manager.lvl = b.mgr | 0; } });
    if (s.curMgr === undefined) s.curMgr = null;
    if (!s.rival) s.rival = newRival(s.city);
    s.platforms = (s.platforms || []).filter(function (id) { return PLAT[id]; });
    if (s.delivery && !s.platforms.length) s.platforms = [PLATFORMS[0].id];
    s.recent = Array.isArray(s.recent) ? s.recent.slice(-5) : [];
    s.storeDay = Math.max(1, s.storeDay | 0 || s.day || 1);
    s.achievements = (s.achievements || []).filter(function (id) { return ACHS.some(function (a) { return a.id === id; }); });
    save = s;
    var slots = upgVal('menuSlots');
    if (s.menu.length > slots) s.menu = s.menu.slice(0, slots);
    if (!s.menu.some(function (id) { return !isDrink(REC[id]); })) {
      var f = s.unlocked.filter(function (id) { return !isDrink(REC[id]); })[0];
      if (f) { if (s.menu.length >= slots) s.menu.pop(); s.menu.unshift(f); }
    }
    if (s.today && (s.today.day !== s.day || !EVT[s.today.eventId])) s.today = null;
    return s;
  }
  function persist() { if (!save) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } }
  function loadSave() {
    try { var raw = localStorage.getItem(SAVE_KEY); if (!raw) return null; return JSON.parse(raw); } catch (e) { return null; }
  }
  function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
  // ---- 手动存档位 + 存档码（存档码可跨设备/跨浏览器，不依赖账号） ----
  var SLOT_KEY = 'hk_diner_slot_';
  function slotRead(i) { try { var r = localStorage.getItem(SLOT_KEY + i); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  function slotWrite(i, obj) { try { localStorage.setItem(SLOT_KEY + i, JSON.stringify(obj)); return true; } catch (e) { return false; } }
  function nowStamp() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function encodeSave(o) { try { o = Object.assign({}, o, { savedAt: nowStamp() }); return 'HKD1-' + btoa(unescape(encodeURIComponent(JSON.stringify(o)))); } catch (e) { return ''; } }
  function decodeSave(code) {
    try {
      code = String(code || '').replace(/\s+/g, '');
      if (code.indexOf('HKD1-') !== 0) return null;
      var o = JSON.parse(decodeURIComponent(escape(atob(code.slice(5)))));
      return sanitize(o);
    } catch (e) { return null; }
  }
  function saveSummary(o) {
    if (!o) return '';
    var st = starsOf(o.rep || 0);
    return '第 ' + (o.day || 1) + ' 天 · ' + money(o.money || 0) + ' · ' + starStr(st) + ' ' + titleOf(st);
  }
  // 存档只在「早晨/经营中心/标题」这些天与天之间的时刻有效，营业中进度不写入
  function applyLoaded(s) {
    save = s; persist();
    closeSaveOv();
    toast('📂 读档成功：第 ' + s.day + ' 天', 'ok');
    if (save.phase === 'hub') enterHub(); else enterMorning();
  }
  function closeSaveOv() { var o = app.querySelector('.hk-save-ov'); if (o) o.remove(); ui.armed = null; ui.codeIn = ''; }
  function openSaveOv() {
    closeSaveOv();
    var ov = el('div', 'overlay hk-center hk-save-ov');
    ov.setAttribute('data-act', 'save-close');
    (app.firstChild || app).appendChild(ov);
    renderSaveOv();
  }
  // 存档面板分两页：「存档位」存在这台设备上，「存档码」用来换设备
  function renderSaveOv() {
    var ov = app.querySelector('.hk-save-ov'); if (!ov) return;
    var canSave = !!save && phase !== 'biz';
    var tab = ui.saveTab === 'code' ? 'code' : 'slots';
    var keepIn = ov.querySelector('#hk-code-in'); if (keepIn) ui.codeIn = keepIn.value;
    var first = !ov.firstChild;
    var seg = function (id, icn, label) { return '<button class="hk-seg-btn' + (tab === id ? ' is-on' : '') + '" role="tab" aria-selected="' + (tab === id) + '" data-act="save-tab" data-id="' + id + '">' + ic(icn) + label + '</button>'; };
    var h = '<div class="card hk-modal hk-save-card' + (first ? ' is-in' : '') + '" role="dialog" aria-label="存档"><div class="hk-save-top"><div class="display hk-modal-h">' + ic('save') + '存档</div>' +
      '<button class="hk-icon-btn hk-save-x" data-act="save-close" aria-label="关闭">' + (ic('cross') || '×') + '</button></div>' +
      '<div class="hk-seg" role="tablist">' + seg('slots', 'slots', '存档位') + seg('code', 'code', '存档码') + '</div><div class="hk-save-body" data-tab="' + tab + '">';
    if (tab === 'slots') {
      h += '<p class="hk-muted hk-small">每晚打烊会自动存档。下面 3 个存档位保存在这台设备的浏览器里。换手机或者换浏览器，请用「存档码」。</p>';
      for (var i = 1; i <= 3; i++) {
        var o = slotRead(i);
        var armSave = ui.armed === 'save' + i, armLoad = ui.armed === 'load' + i;
        h += '<div class="hk-slot' + (o ? ' is-used' : '') + '"><span class="hk-slot-no num">' + i + '</span><div class="hk-slot-info"><b>存档 ' + i + '</b><span class="hk-small ' + (o ? '' : 'hk-muted') + '">' + (o ? esc(saveSummary(o)) + (o.savedAt ? '<br><span class="hk-muted">' + esc(o.savedAt) + '</span>' : '') : '空') + '</span></div>' +
          '<div class="hk-slot-btns">' +
          '<button class="btn btn-sm ' + (armSave ? 'btn-danger' : 'btn-primary') + '" data-act="slot-save" data-id="' + i + '"' + (canSave ? '' : ' disabled') + '>' + (armSave ? '确定覆盖' : '保存') + '</button>' +
          '<button class="btn btn-sm ' + (armLoad ? 'btn-danger' : '') + '" data-act="slot-load" data-id="' + i + '"' + (o ? '' : ' disabled') + '>' + (armLoad ? '确定读取' : '读取') + '</button>' +
          '</div></div>';
      }
      if (!canSave && phase === 'biz') h += '<p class="hk-small hk-muted">营业结束后才能保存。</p>';
    } else {
      var code = canSave ? encodeSave(save) : '';
      h += '<div class="hk-code"><div class="hk-code-h"><b>' + ic('copy') + '导出</b><span class="hk-small hk-muted">复制保存好，在任何设备粘贴导入</span></div>' +
        (canSave ? '<div class="hk-code-meta">这段码的进度：<b>' + esc(saveSummary(save)) + '</b><br><span class="hk-muted">复制后可粘贴到备忘录，核对开头结尾：' + esc(code.slice(0, 11)) + '…' + esc(code.slice(-6)) + '</span></div><textarea id="hk-code-out" class="hk-code-ta" readonly rows="3">' + esc(code) + '</textarea><button class="btn btn-sm btn-yolk btn-block" data-act="code-copy">' + ic('copy') + '复制存档码</button>' : '<p class="hk-small hk-muted">' + (save ? '营业结束后才能导出存档码。' : '开始游戏后才有存档码。') + '</p>') +
        '</div><div class="hk-code hk-code-inbox"><div class="hk-code-h"><b>' + ic('code') + '导入</b><span class="hk-small hk-muted">会替换当前进度</span></div>' +
        '<textarea id="hk-code-in" class="hk-code-ta" rows="3" placeholder="在这里粘贴存档码（HKD1-开头）"></textarea>' +
        '<button class="btn btn-sm btn-block ' + (ui.armed === 'import' ? 'btn-danger' : '') + '" data-act="code-import">' + (ui.armed === 'import' ? '确定导入（会替换当前进度）' : '导入存档码') + '</button></div>';
    }
    h += (ui.saveMsg ? '<p class="hk-small hk-save-msg">' + esc(ui.saveMsg) + '</p>' : '') + '</div></div>';
    ov.innerHTML = h;
    var inp = ov.querySelector('#hk-code-in'); if (inp && ui.codeIn) inp.value = ui.codeIn;
    ui.saveMsg = '';
  }
  function saveAction(act, id, t, e) {
    switch (act) {
      case 'save-open': openSaveOv(); return true;
      case 'save-close': if (e.target === t || t.tagName === 'BUTTON') closeSaveOv(); return true;
      case 'slot-save':
        if (!save || phase === 'biz') return true;
        if (slotRead(id) && ui.armed !== 'save' + id) { ui.armed = 'save' + id; renderSaveOv(); return true; }
        ui.armed = null;
        var o = JSON.parse(JSON.stringify(save));
        var d = new Date(); o.savedAt = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
        persist();
        ui.saveMsg = slotWrite(id, o) ? '✅ 已保存到存档 ' + id : '⚠️ 这个浏览器不允许本地存储，请改用存档码';
        renderSaveOv(); return true;
      case 'slot-load':
        if (ui.armed !== 'load' + id) { ui.armed = 'load' + id; renderSaveOv(); return true; }
        var so = slotRead(id); var sv = so ? sanitize(so) : null;
        if (!sv) { ui.armed = null; ui.saveMsg = '⚠️ 存档损坏，无法读取'; renderSaveOv(); return true; }
        applyLoaded(sv); return true;
      case 'code-copy': {
        var ta = app.querySelector('#hk-code-out'); if (!ta) return true;
        var done = function () { ui.saveMsg = '✅ 已复制，粘贴到备忘录或发给自己保存'; var tx = ta.value; renderSaveOv(); };
        var fb = function () { ta.focus(); ta.select(); try { document.execCommand('copy'); } catch (er) { } ui.saveMsg = '已选中存档码，请手动复制'; var m = app.querySelector('.hk-save-msg'); if (!m) { var p = el('p', 'hk-small hk-save-msg', ui.saveMsg); ta.parentNode.insertBefore(p, ta.nextSibling.nextSibling); } ui.saveMsg = ''; };
        try { navigator.clipboard.writeText(ta.value).then(done, fb); } catch (er) { fb(); }
        return true;
      }
      case 'code-import': {
        var inp = app.querySelector('#hk-code-in'); var code = inp ? inp.value : '';
        var sv2 = decodeSave(code);
        if (!sv2) { ui.armed = null; ui.saveMsg = '⚠️ 存档码不对：请确认完整复制了 HKD1- 开头的整段文字'; renderSaveOv(); return true; }
        if (ui.armed !== 'import') {
          ui.armed = 'import';
          var warn = save && sv2.day < save.day ? '\n⚠️ 这段码比你当前进度（第 ' + save.day + ' 天）早了 ' + (save.day - sv2.day) + ' 天，确认是最新的码吗？' : '';
          ui.saveMsg = '将读取：' + saveSummary(sv2) + (sv2.savedAt ? '（导出于 ' + sv2.savedAt + '）' : '') + warn;
          renderSaveOv(); return true;
        }
        applyLoaded(sv2); return true;
      }
    }
    return false;
  }

  // ================================================================
  // 规则辅助
  // ================================================================
  function upgLevel(id) { return (save.upgrades[id] | 0); }
  function upgVal(effect) {
    var defs = { tables: C.startTables || 2, menuSlots: C.startMenuSlots || 4, patience: 1, spawn: 1, ease: 0, chefSpeed: 1, repGain: 1, deliveryRate: 1, deliveryTime: 1, deliverySize: 0 };
    var v = defs[effect];
    UPGRADES.forEach(function (u) {
      if (u.effect !== effect) return;
      var lv = upgLevel(u.id); if (lv <= 0 || !u.levels[lv - 1]) return;
      var val = num(u.levels[lv - 1].value, v);
      if (effect === 'tables' || effect === 'menuSlots' || effect === 'ease' || effect === 'deliverySize') v = Math.max(v, val); else v *= val;
    });
    if (effect === 'tables') v = clamp(Math.round(v), 1, C.maxTables || 12);
    if (effect === 'menuSlots') v = Math.max(1, Math.round(v));
    if (effect === 'ease') v = clamp(v, 0, 0.3);
    return v;
  }
  function stType(s) { return STAFF_BY_ID[s.typeId]; }
  function stLevel(s) { var t = stType(s); return t.levels[Math.min(s.level, t.levels.length - 1)] || {}; }
  function roleBonus(role) { var b = 0; save.staff.forEach(function (s) { var t = stType(s); if (t && t.role === role) b += num(stLevel(s).bonus, 0); }); return b; }
  function totalWages() { var w = 0; save.staff.forEach(function (s) { w += num(stLevel(s).wage, 0); }); return w; }
  function mCount(rid) { return save.mastery[rid] | 0; }
  function mLevel(rid) { var c = mCount(rid), l = 0; MASTERY.forEach(function (th, i) { if (c >= th) l = i; }); return l; }
  function mMul(rid) { return 1 + 0.08 * mLevel(rid); }
  function cityOf() { return (save && CITY[save.city]) || CITIES[0]; }
  function cityIdx(id) { for (var i = 0; i < CITIES.length; i++) if (CITIES[i].id === id) return i; return 0; }
  function dishPrice(rid) { return num(REC[rid].price, 10) * mMul(rid) * num(cityOf().priceMul, 1); }
  // 客流：口碑、招牌、城市、菜单丰富度、店面容量都会放大
  function varietyMul() { return 1 + 0.04 * Math.max(0, save.menu.length - 4); }
  function capacityMul() { return 0.6 + 0.2 * upgVal('tables'); }
  function flowMul() { return (1 + 0.15 * stars()) * upgVal('spawn') * num(cityOf().spawnMul, 1) * varietyMul() * capacityMul() * rivalMul(); }
  // ---- 竞争对手 ----
  var RIVAL_DEF = {
    hk: { name: '金记冰室', icon: '🧊', power: 3 }, gz: { name: '西关荣华楼', icon: '🏮', power: 3 },
    sz: { name: '南山潮汕大排档', icon: '🦪', power: 4 }, sh: { name: '弄堂阿婆面馆', icon: '🍜', power: 4 },
    cd: { name: '春熙巴适火锅', icon: '🌶️', power: 5 }, bj: { name: '胡同御膳坊', icon: '🏯', power: 5 }
  };
  function newRival(cid) { var d = RIVAL_DEF[cid] || { name: '对街茶楼', icon: '🏪', power: 3 }; return { name: d.name, icon: d.icon, power: d.power, acquired: false }; }
  function rivalMul() {
    var r = save && save.rival; if (!r) return 1;
    if (r.acquired) return 1.12;
    return clamp(1 - 0.07 * Math.max(0, r.power - stars()), 0.6, 1);
  }
  function rivalCounterCost() { return Math.round(250 * num(cityOf().priceMul, 1) * (1 + stars())); }
  function rivalBuyCost() { var r = save.rival; return Math.round(6000 * num(cityOf().priceMul, 1) * (r ? r.power : 3)); }
  function canBuyRival() { var r = save.rival; return r && !r.acquired && (stars() >= r.power + 1 || stars() >= MAXSTARS); }
  var RIVAL_ACTS = {
    promo: { name: '半价促销', icon: '🏷️', desc: '对面贴出"全场半价"，今日客流 ×0.75', counter: '跟进优惠' },
    poach: { name: '高薪挖角', icon: '💼', desc: '对面开高薪想挖走你的员工', counter: '加薪挽留' },
    smear: { name: '网上差评', icon: '📉', desc: '有人在网上刷差评，开门前口碑会下跌', counter: '公关澄清' },
    pricewar: { name: '价格战', icon: '⚔️', desc: '对面降价抢客，今日售价 ×0.9', counter: '会员回馈' }
  };
  function genRivalAct() {
    var r = save.rival; if (!r || r.acquired || (save.storeDay || 1) < 2) return null;
    if (Math.random() > 0.35 + 0.05 * Math.max(0, r.power - stars())) return null;
    var types = ['promo', 'smear', 'pricewar']; if (save.staff.length) types.push('poach', 'poach');
    var t = pick(types), a = { type: t, countered: false, cost: rivalCounterCost() };
    if (t === 'poach') { var st = pick(save.staff); a.staffUid = st.uid; a.staffName = st.name; a.cost = Math.round(num(stLevel(st).wage, 50) * 6); }
    if (t === 'smear') a.rep = 15 + 10 * stars();
    return a;
  }
  function rivalHtml() {
    var r = save.rival; if (!r) return '';
    var a = save.today && save.today.rival;
    var h = '<section class="card hk-sec hk-rival"><div class="hk-sec-h display">' + esc(r.icon) + ' 对手：' + esc(r.name) + (r.acquired ? ' <span class="chip hk-chip-ok">已收购</span>' : ' <span class="chip">实力 ' + '★'.repeat(r.power) + '</span>') + '</div>';
    if (r.acquired) h += '<p class="hk-muted">对手已被你收编成供应商，客流 ×1.12。</p>';
    else {
      var m = rivalMul();
      h += '<p class="hk-muted hk-small">' + (m < 1 ? '对手比你口碑高，正在抢你的客人：客流 ' + mul(m) + '。把口碑做到超过它，压力就没了。' : '你的口碑已经压过对手，它抢不走你的客人。') + '</p>';
      if (a) {
        var def = RIVAL_ACTS[a.type];
        var desc = a.type === 'poach' ? '对面开高薪想挖走 ' + a.staffName + '，不挽留今天就会走人' : a.type === 'smear' ? def.desc + '（−' + a.rep + ' 口碑）' : def.desc;
        h += '<div class="hk-rival-act ' + (a.countered ? 'is-done' : '') + '"><span class="hk-ra-ic">' + def.icon + '</span><div class="hk-ra-main"><b>今日动作：' + def.name + '</b><span>' + esc(desc) + '</span></div>' +
          (a.countered ? '<span class="chip hk-chip-ok">已化解</span>' : btnSpend('rival-counter', 'x', def.counter + ' ' + money(a.cost), a.cost)) + '</div>';
      } else h += '<div class="hk-rival-act is-done"><span class="hk-ra-ic">😴</span><div class="hk-ra-main"><b>对手今天没动静</b><span>安心营业。</span></div></div>';
      if (canBuyRival()) h += '<div class="hk-row-act hk-row-act-wide">' + btnSpend('rival-buy', 'x', '🤝 收购' + esc(r.name) + ' ' + money(rivalBuyCost()), rivalBuyCost()) + '</div>';
      else h += '<p class="hk-small hk-muted">口碑达到 ' + Math.min(MAXSTARS, r.power + 1) + ' 星后可以收购对手。</p>';
    }
    return h + '</section>';
  }
  // ---- 店长 ----
  var MGR_SURN = ['陈', '李', '黄', '张', '何', '梁', '林', '吴', '郑', '罗', '周', '冯', '谭', '杜', '邓'];
  function newManager() { return { name: pick(MGR_SURN) + pick(['生', '姐', '哥', '太', '叔']), skill: Math.round(rnd(0.7, 1.35) * 100) / 100, lvl: 0, seed: rint(1, 999999) }; }
  function mgrGrade(k) { return k >= 1.25 ? 'S' : k >= 1.1 ? 'A' : k >= 0.95 ? 'B' : k >= 0.82 ? 'C' : 'D'; }
  // 员工上限随卡座数扩大
  function staffCap(t) {
    var n = upgVal('tables'), dyn = 1;
    switch (t.role) {
      case 'chef': dyn = Math.ceil(n * 0.75); break;
      case 'waiter': dyn = Math.ceil(n / 2); break;
      case 'barista': dyn = Math.ceil(n / 3); break;
      case 'cashier': dyn = Math.ceil(n / 5); break;
      case 'packer': dyn = save.platforms.length + 1; break;
    }
    return Math.max(t.maxCount || 1, dyn);
  }
  function rentToday() { return Math.round(num(C.rentPerDay, 0) * num(cityOf().rentMul, 1) * (1 + 0.08 * Math.max(0, upgVal('tables') - 2))); }
  function mgrShareLv(lv) { var L = BRANCH.managerLevels || []; var l = L[Math.min(lv | 0, L.length - 1)]; return l ? num(l.share, BRANCH.incomeShare) : BRANCH.incomeShare; }
  function mgrShare(b) { return mgrShareLv(b.manager ? b.manager.lvl : 0); }
  function branchIncome(b) { if (!b.manager) return 0; return Math.round(num(b.base, 0) * mgrShare(b) * num(b.manager.skill, 1) * (1 + Math.min(0.6, 0.015 * (b.days | 0)))); }
  function totalBranchIncome() { var t = 0; save.branches.forEach(function (b) { t += branchIncome(b); }); return t; }
  function shopName() { return '巷口茶餐厅' + (save && (save.branches.length || save.city !== CITIES[0].id) ? ' · ' + (cityOf().short || cityOf().name) + '店' : ''); }
  function canSpend(c) { return save.money >= 0 && save.money >= c; }
  function spendReason(c) { return save.money < 0 ? '现金为负' : (save.money < c ? '现金不足' : ''); }
  function effOf(ev) {
    var e = (ev && ev.effects) || {};
    return { spawnMul: num(e.spawnMul, 1), deliveryMul: num(e.deliveryMul, 1), priceMul: num(e.priceMul, 1), patienceMul: num(e.patienceMul, 1), critic: !!e.critic, influencer: !!e.influencer };
  }
  function effChips(ev) {
    var e = effOf(ev), out = [];
    if (e.spawnMul !== 1) out.push('客流 ' + mul(e.spawnMul));
    if (e.deliveryMul !== 1) out.push('外卖 ' + mul(e.deliveryMul));
    if (e.priceMul !== 1) out.push('售价 ' + mul(e.priceMul));
    if (e.patienceMul !== 1) out.push('耐心 ' + mul(e.patienceMul));
    if (e.critic) out.push('🧐 食评家到访');
    if (e.influencer) out.push('📸 网红打卡');
    if (!out.length) out.push('一切如常');
    return out;
  }
  function specialCust(kind) {
    var byImpact = function (a, b) { return num(b.repImpact, 1) - num(a.repImpact, 1); };
    var zero = CUSTOMERS.filter(function (c) { return !(c.weight > 0); }).sort(byImpact);
    var pos = CUSTOMERS.filter(function (c) { return c.weight > 0; }).sort(byImpact);
    if (kind === 'influencer') return zero[0] || pos[0];
    return pos[0] || zero[0];
  }
  function hasEquip(id) { return save.equipment.indexOf(id) >= 0; }
  function recipeStatus(r) {
    if (save.unlocked.indexOf(r.id) >= 0) return 'unlocked';
    var res = r.research || { cost: 0, stars: 0 };
    if (r.region && r.region !== save.city) return 'region';
    if (stars() < (res.stars || 0)) return 'stars';
    if (r.equip && !hasEquip(r.equip)) return 'equip';
    return 'available';
  }
  function menuFoods() { return save.menu.filter(function (id) { return REC[id] && !isDrink(REC[id]); }); }
  function menuDrinks() { return save.menu.filter(function (id) { return REC[id] && isDrink(REC[id]); }); }

  function genToday() {
    var pool = EVENTS.filter(function (e) { return (e.minDay || 1) <= save.day; });
    if (!pool.length) pool = EVENTS.slice();
    var ev = pool.length ? wpick(pool, function (e) { return num(e.weight, 1); }) : null;
    var gp = shuffle(GOALS.filter(function (g) { return g.type !== 'delivery' || save.delivery; }));
    var goals = [], types = {};
    gp.forEach(function (g) { if (goals.length < 2 && !types[g.type]) { types[g.type] = 1; goals.push(g); } });
    save.today = {
      rival: genRivalAct(),
      day: save.day, eventId: ev ? ev.id : null,
      goals: goals.map(function (g) {
        var n = g.type === 'noangry' ? 0 : Math.max(1, Math.round((num(g.base, 1) + num(g.perDay, 0) * ((save.storeDay || save.day) - 1)) * (g.type === 'earn' ? num(cityOf().priceMul, 1) : 1)));
        return { type: g.type, n: n, reward: num(g.reward, 0), text: String(g.text || '').replace('{n}', n) };
      })
    };
  }
  function goalState(g, td, final) {
    var cur = 0, done = false, fail = false;
    switch (g.type) {
      case 'earn': cur = td.income; break;
      case 'serve': cur = td.served; break;
      case 'perfect': cur = td.perfect; break;
      case 'delivery': cur = td.deliveries; break;
      case 'noangry': cur = td.angry; fail = td.angry > 0; done = final && !fail; return { cur: cur, done: done, fail: fail };
    }
    done = cur >= g.n;
    return { cur: cur, done: done, fail: final && !done };
  }
  function goalShort(g, td) {
    var st = goalState(g, td, false);
    var txt = g.type === 'noangry' ? (st.fail ? '有人生气' : '零投诉') : (g.type === 'earn' ? '¥' + Math.round(st.cur) + '/' + g.n : Math.round(st.cur) + '/' + g.n);
    return { ic: goalIc(g.type), txt: txt, cls: st.done ? 'is-done' : st.fail ? 'is-fail' : '', p: g.type === 'noangry' ? (st.fail ? 0 : 1) : clamp(st.cur / Math.max(1, g.n), 0, 1) };
  }
  function achValue(type) {
    switch (type) {
      case 'earned': return save.stats.earned;
      case 'served': return save.stats.served;
      case 'stars': return stars();
      case 'recipes': return save.unlocked.length;
      case 'perfect': return save.stats.perfect;
      case 'days': return save.stats.days;
      case 'delivered': return save.stats.delivered;
      case 'staff': return save.staff.length;
      case 'branches': return save.branches.length;
    }
    return 0;
  }
  function checkAchievements(announce) {
    var got = [];
    ACHS.forEach(function (a) {
      if (save.achievements.indexOf(a.id) >= 0 || !a.check) return;
      if (achValue(a.check.type) >= num(a.check.value, Infinity)) {
        save.achievements.push(a.id); save.money += num(a.reward, 0); got.push(a);
        if (announce) { toast('🏆 成就达成：' + a.name + (a.reward ? '  +' + money(a.reward) : ''), 'gold'); sfx('perfect'); }
      }
    });
    return got;
  }

  // ================================================================
  // 音效（WebAudio，交互后创建）
  // ================================================================
  var SND = function () { return window.Sound; };
  var muted = false; // true = 音效与音乐全关
  function audioIcon() {
    var S = SND(), n = !S ? (muted ? 'sound-off' : 'sound') : (!S.sfxOn() ? 'sound-off' : (!S.musicOn() ? 'sound-fx' : 'sound'));
    return ic(n) || (n === 'sound-off' ? '🔇' : n === 'sound-fx' ? '🔉' : '🔊');
  }
  try { if (SND()) muted = !SND().sfxOn(); } catch (e) { }
  function initAudio() { try { if (SND()) SND().unlock(); } catch (e) { } }
  document.addEventListener('pointerdown', initAudio, { passive: true });
  function sfx(name) { try { if (SND()) SND().sfx(name); } catch (e) { } }
  function scene(n) { try { if (SND()) SND().scene(n); } catch (e) { } }
  function duck(on) { try { if (SND()) SND().duck(on); } catch (e) { } }
  // 静音按钮循环：全开 → 关音乐 → 全关 → 全开
  function cycleAudio() {
    var S = SND(); if (!S) return;
    if (S.sfxOn() && S.musicOn()) { S.setMusic(false); toast('🎵 背景音乐已关，保留音效'); }
    else if (S.sfxOn()) { S.setSfx(false); S.setMusic(false); toast('🔇 已静音'); }
    else { S.setSfx(true); S.setMusic(true); toast('🔊 音乐与音效已开启'); }
    muted = !S.sfxOn();
    try { if (MG() && typeof MG().setSound === 'function') MG().setSound(S.sfxOn()); } catch (e) { }
    app.querySelectorAll('[data-act="mute"]').forEach(function (b) { b.innerHTML = audioIcon(); });
  }

  // ================================================================
  // 反馈：飘字、提示、闪光
  // ================================================================
  var fx = el('div', 'hk-fx'); document.body.appendChild(fx);
  var toasts = el('div', 'hk-toasts'); toasts.setAttribute('aria-live', 'polite'); fx.appendChild(toasts);
  function rectOf(t) { if (!t) return null; if (t.getBoundingClientRect) { var r = t.getBoundingClientRect(); if (!r.width && !r.height) return null; return r; } return t; }
  // 提示开头的表情单独放进一个小圆牌
  var EMO = null;
  try { EMO = new RegExp('^((?:\\p{Extended_Pictographic}|\\p{Regional_Indicator})(?:\\uFE0F|\\u200D\\p{Extended_Pictographic})*)\\s*', 'u'); } catch (e) { EMO = null; }
  function floatText(target, text, cls, dy, delay) {
    if (delay) { setTimeout(function () { floatText(target, text, cls, dy); }, delay); return; }
    var r = rectOf(target); if (!r) return;
    var pre = cls === 'is-money' ? ic('coin') : (cls === 'is-rep' && /口碑/.test(text)) ? ic('star') : '';
    var f = el('div', 'hk-float ' + (cls || ''), pre + '<span>' + esc(text) + '</span>');
    f.style.left = clamp(r.left + r.width / 2, 56, window.innerWidth - 56) + 'px';
    f.style.top = (r.top + r.height * 0.35 + (dy || 0)) + 'px';
    fx.appendChild(f);
    setTimeout(function () { f.remove(); }, 1300);
  }
  function toast(text, cls) {
    text = String(text == null ? '' : text);
    var m = EMO ? EMO.exec(text) : null;
    var t = el('div', 'hk-toast ' + (cls || ''), (m ? '<span class="hk-toast-ic">' + esc(m[1]) + '</span>' : '') + '<span class="hk-toast-tx">' + esc(m ? text.slice(m[0].length) : text) + '</span>');
    toasts.appendChild(t);
    var list = toasts.querySelectorAll('.hk-toast:not(.is-out)');
    if (list.length > (phase === 'biz' ? 2 : 3)) list[0].remove();
    setTimeout(function () { t.classList.add('is-out'); }, 1900);
    setTimeout(function () { t.remove(); }, 2300);
  }
  // 一把小碎片从一点散开（金星、彩纸、水花）。只动 transform 和 opacity。
  function burst(x, y, o) {
    if (rm()) return;
    o = o || {};
    var n = o.n || 8;
    for (var i = 0; i < n; i++) {
      var s = el('i', 'hk-pt ' + (o.cls || ''), o.html || null);
      if (o.colors) s.style.background = pick(o.colors);
      s.style.left = x + 'px'; s.style.top = y + 'px';
      if (!s.animate) return;
      fx.appendChild(s);
      var a = (o.angle != null ? o.angle : rnd(0, 6.283)) + (o.spread != null ? rnd(-o.spread, o.spread) : 0), d = rnd((o.dist || 40) * 0.45, o.dist || 40);
      var dx = Math.cos(a) * d, dy = Math.sin(a) * d;
      var an = s.animate([
        { transform: 'translate(-50%,-50%) scale(' + (o.s0 || 1) + ')', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + (dx * 0.8).toFixed(1) + 'px), calc(-50% + ' + (dy * 0.8).toFixed(1) + 'px)) scale(1) rotate(' + rnd(-80, 80).toFixed(0) + 'deg)', opacity: 1, offset: 0.55 },
        { transform: 'translate(calc(-50% + ' + dx.toFixed(1) + 'px), calc(-50% + ' + (dy + (o.gravity || 0)).toFixed(1) + 'px)) scale(' + (o.s1 == null ? 0.3 : o.s1) + ') rotate(' + rnd(-160, 160).toFixed(0) + 'deg)', opacity: 0 }
      ], { duration: (o.dur || 620) * rnd(0.8, 1.2), delay: o.delay ? rnd(0, o.delay) : 0, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'both' });
      an.onfinish = (function (s) { return function () { s.remove(); }; })(s);
    }
  }
  var CONFETTI = ['#F3B63F', '#D9432B', '#2A8A72', '#FFFDF6', '#F39DB3', '#7FA9DC'];
  // 「S 完美出品！」：一条金色横幅落在餐厅上方，不再整屏发白
  function goldFlash(text) {
    var host = V.hall && V.hall.isConnected ? V.hall.getBoundingClientRect() : null;
    var x = host ? host.left + host.width / 2 : window.innerWidth / 2;
    var y = host ? host.top + Math.min(host.height * 0.34, 150) : window.innerHeight * 0.3;
    var f = el('div', 'hk-banner', '<span class="hk-banner-in display">' + ic('sparkle') + '<b>' + esc(text || 'S 完美！') + '</b>' + ic('sparkle') + '</span>');
    f.style.left = x + 'px'; f.style.top = y + 'px';
    fx.appendChild(f); setTimeout(function () { f.remove(); }, 1500);
    burst(x, y, { n: 18, cls: 'is-confetti', colors: CONFETTI, dist: 150, gravity: 60, dur: 950, spread: 3.2, angle: -1.57 });
    burst(x, y, { n: 8, cls: 'is-star', html: ic('star', 18), dist: 120, dur: 800, delay: 120 });
  }
  function bumpCash() { if (V.cash) { V.cash.classList.remove('is-bump'); void V.cash.offsetWidth; V.cash.classList.add('is-bump'); } }
  // 收钱：几枚铜钱从卡座飞进现金
  function flyCoin(fromEl, toEl) {
    var a = rectOf(fromEl), b = rectOf(toEl); if (!a || !b) return;
    var x0 = a.left + a.width / 2, y0 = a.top + a.height * 0.6, x1 = b.left + 13, y1 = b.top + b.height / 2;
    var n = rm() ? 1 : 5;
    for (var i = 0; i < n; i++) {
      var c = el('div', 'hk-coin', ic('coin', 22) || '🪙');
      var sx = x0 + (n > 1 ? rnd(-16, 16) : 0), sy = y0 + (n > 1 ? rnd(-8, 8) : 0);
      c.style.left = sx + 'px'; c.style.top = sy + 'px';
      fx.appendChild(c);
      var done = (function (c) { return function () { c.remove(); bumpCash(); }; })(c);
      if (c.animate) {
        var an = c.animate([
          { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 },
          { transform: 'translate(calc(-50% + ' + rnd(-18, 18).toFixed(1) + 'px), calc(-50% - ' + rnd(26, 58).toFixed(1) + 'px)) scale(1.15)', opacity: 1, offset: 0.3 },
          { transform: 'translate(calc(-50% + ' + (x1 - sx).toFixed(1) + 'px), calc(-50% + ' + (y1 - sy).toFixed(1) + 'px)) scale(.6)', opacity: 0.95 }
        ], { duration: 640, delay: i * 70, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'both' });
        an.onfinish = done;
      } else setTimeout(done, 600);
    }
  }
  // 点单：一张小单子从卡座飞到出菜单
  function flyNote(fromEl, toEl) {
    if (rm()) return;
    var a = rectOf(fromEl), b = rectOf(toEl); if (!a || !b) return;
    var c = el('div', 'hk-fly', ic('note', 26));
    var x0 = a.left + a.width / 2, y0 = a.top + a.height * 0.3;
    var x1 = clamp(b.left + Math.min(b.width, 160) / 2, 24, window.innerWidth - 24), y1 = b.top + 18;
    c.style.left = x0 + 'px'; c.style.top = y0 + 'px';
    if (!c.animate) return;
    fx.appendChild(c);
    var an = c.animate([
      { transform: 'translate(-50%,-50%) scale(.5) rotate(-12deg)', opacity: 0 },
      { transform: 'translate(-50%, calc(-50% - 22px)) scale(1.15) rotate(6deg)', opacity: 1, offset: 0.25 },
      { transform: 'translate(calc(-50% + ' + (x1 - x0).toFixed(1) + 'px), calc(-50% + ' + (y1 - y0).toFixed(1) + 'px)) scale(.7) rotate(0deg)', opacity: 0.9 }
    ], { duration: 520, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'both' });
    an.onfinish = function () { c.remove(); };
  }
  // 客人气走：屏幕四边闪一下红
  function edgePulse() {
    if (rm()) return;
    var e = el('div', 'hk-edge'); fx.appendChild(e); setTimeout(function () { e.remove(); }, 700);
  }

  // ================================================================
  // 全局状态与流程
  // ================================================================
  var phase = 'title';
  var run = null;          // 当天营业的运行时状态
  var paused = false;
  var speed = 1;
  var rafId = 0, lastTs = 0;
  var V = {};              // 营业画面 DOM 引用
  var ui = { tab: 'staff', expanded: {}, fireConfirm: null, restartConfirm: false, settle: null };

  var THEME = { title: '#0B2A24', biz: '#0F3D33' };
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  var shownPhase = '';
  function setScreen(html, cls) {
    closeFx();
    // 进场动画只在换画面时播；同一个画面里重画（上架一道菜、买一样东西）不再播
    var enter = shownPhase !== phase;
    shownPhase = phase;
    app.innerHTML = '<div class="hk-app ' + (cls || '') + (enter ? ' is-enter' : '') + '">' + html + '</div>';
    V = {};
    // 进场动画播完就把记号拿掉：不然别的动画（比如客人气走时卡座晃一下）一结束，进场动画会再播一次
    if (enter) { var shown = app.firstChild; setTimeout(function () { shown.classList.remove('is-enter'); }, 1700); }
    document.body.setAttribute('data-phase', phase);
    if (phase !== 'biz') fx.style.removeProperty('--hud-h');
    if (themeMeta) themeMeta.setAttribute('content', THEME[phase] || '#E6F0EA');
    pageTo(0);
    return app.firstChild;
  }
  // 长页面是在 body 里滚的（html 和 body 都只有一屏高），所以滚动位置要读写 body
  function pageY() { return document.body.scrollTop || window.scrollY || 0; }
  function pageTo(y) { document.body.scrollTop = y; window.scrollTo(0, y); }
  function closeFx() { fx.querySelectorAll('.hk-float,.hk-coin,.hk-pt,.hk-fly,.hk-banner,.hk-edge').forEach(function (n) { n.remove(); }); }
  // 数字滚动到目标值（现金、结算）。减弱动效时直接显示结果。
  function countTo(node, from, to, fmt, ms, done) {
    if (!node) { if (done) done(); return; }
    if (rm() || from === to || !window.requestAnimationFrame) { node.textContent = fmt(to); if (done) done(); return; }
    var t0 = 0;
    node._count = to;
    (function step(ts) {
      if (!node.isConnected || node._count !== to) return;
      if (!t0) t0 = ts;
      var k = clamp((ts - t0) / (ms || 600), 0, 1), e = 1 - Math.pow(1 - k, 3);
      node.textContent = fmt(Math.round(from + (to - from) * e));
      if (k < 1) requestAnimationFrame(step); else if (done) done();
    })(performance.now());
  }
  function rerender() {
    var y = pageY();
    if (phase === 'hub') renderHub(true);
    else if (phase === 'morning') renderMorning();
    else if (phase === 'title') renderTitle();
    else return;
    pageTo(y);
  }

  // ---------------- 标题页 ----------------
  function renderTitle() {
    phase = 'title'; scene('title');
    stopLoop();
    var raw = loadSave();
    var s = raw ? sanitize(raw) : null;
    save = s;
    var art = '', sky = '';
    try { if (window.Art) { art = window.Art.scene(); sky = window.Art.skyline(); } } catch (e) { }
    var h = '<div class="hk-title">' +
      '<div class="hk-title-sky" aria-hidden="true"><i class="hk-moon"></i></div>' +
      '<div class="hk-title-bar"><a class="hk-allgames" href="../" aria-label="全部游戏">' + ic('back') + '全部游戏</a>' +
      '<button class="hk-allgames hk-fb" data-fb="lobby">' + ic('mail') + '反馈</button>' +
      '<button class="hk-icon-btn" data-act="mute" aria-label="静音">' + audioIcon() + '</button></div>' +
      '<div class="hk-title-stage"><div class="hk-title-city" aria-hidden="true">' + sky + '</div><div class="hk-shopfront">' +
      '<div class="hk-neon display" role="img" aria-label="巷口茶餐厅"><span class="hk-neon-sm">巷口</span><span class="hk-neon-lg">茶餐厅</span></div>' +
      '<div class="hk-shop-art">' + art + '</div>' +
      '</div></div>' +
      '<div class="hk-title-panel">' +
      '<p class="hk-title-sub">冻柠茶、菠萝油、扬州炒饭——<br>从路边摊做起，做成港岛传奇。</p>' +
      '<div class="hk-title-btns">';
    if (s) {
      h += '<button class="btn btn-primary btn-block hk-big is-cta" data-act="continue">继续营业 · 第 <span class="num">' + s.day + '</span> 天' + ic('next') + '</button>' +
        '<div class="hk-title-meta"><span class="hk-tm-cash num">' + ic('coin') + money(s.money) + '</span>' + starsHtml(starsOf(s.rep)) + '<span>' + esc(titleOf(starsOf(s.rep))) + '</span></div>';
      if (ui.restartConfirm) {
        h += '<div class="card hk-confirm-box"><p>确定清空存档、从第 1 天重新开始？</p><div class="hk-row-btns"><button class="btn btn-danger" data-act="restart-yes">确定重来</button><button class="btn" data-act="restart-no">取消</button></div></div>';
      } else h += '<button class="btn btn-block" data-act="restart">' + ic('refresh') + '重新开始</button>';
    } else {
      h += '<button class="btn btn-primary btn-block hk-big is-cta" data-act="new">新游戏' + ic('next') + '</button>';
    }
    h += '<button class="btn btn-block" data-act="save-open">' + ic('save') + '存档 / 读档 / 存档码</button>';
    h += '</div><p class="hk-title-tip">营业中点客人卡座点单，点出菜单的纸条亲手做菜。做得越好，小费越多。</p></div></div>';
    setScreen(h, 'is-title');
  }

  function startNewGame() {
    ui.restartConfirm = false;
    save = newSave();
    persist();
    enterMorning();
  }
  function continueGame() {
    var raw = loadSave(); var s = raw ? sanitize(raw) : null;
    if (!s) return startNewGame();
    save = s;
    if (save.phase === 'hub') enterHub(); else enterMorning();
  }

  // ---------------- 早晨 ----------------
  function enterMorning() {
    phase = 'morning';
    stopLoop(); run = null;
    if (!save.today || save.today.day !== save.day) genToday();
    save.phase = 'morning';
    persist();
    renderMorning();
    window.scrollTo(0, 0);
  }
  var GOAL_IC = { earn: 'coin', serve: 'people', perfect: 'sparkle', noangry: 'smile', delivery: 'scooter' };
  function goalIc(type) { return ic(GOAL_IC[type] || 'target') || GOAL_ICON[type] || '🎯'; }
  // 今天的事件带来的加成：好的绿色，坏的红色，稀客金色
  function effChipsHtml(ev) {
    var e = effOf(ev), out = [];
    var c = function (label, v) { if (v !== 1) out.push('<span class="chip ' + (v > 1 ? 'hk-chip-up' : 'hk-chip-down') + ' num">' + label + ' ' + mul(v) + '</span>'); };
    c('客流', e.spawnMul); c('外卖', e.deliveryMul); c('售价', e.priceMul); c('耐心', e.patienceMul);
    if (e.critic) out.push('<span class="chip hk-chip-yolk">🧐 食评家到访</span>');
    if (e.influencer) out.push('<span class="chip hk-chip-yolk">📸 网红打卡</span>');
    if (!out.length) out.push('<span class="chip">一切如常</span>');
    return out.join('');
  }
  // 日历纸：第几天
  function calHtml(day, sub) {
    return '<div class="hk-cal" aria-label="第 ' + day + ' 天"><span class="hk-cal-top">第</span><b class="hk-cal-n num' + (day > 99 ? ' is-long' : '') + '">' + day + '</b><span class="hk-cal-bot">' + (sub || '天') + '</span></div>';
  }
  function cashPill(cls) {
    return '<div class="hk-cashbig ' + (cls || '') + (save.money < 0 ? ' is-neg' : '') + '">' + ic('coin') + '<span class="num">' + money(save.money) + '</span></div>';
  }
  function renderMorning() {
    scene('morning');
    var ev = EVT[save.today.eventId];
    var s = stars();
    var h = '<div class="hk-page hk-morning">' +
      '<header class="hk-pagehead">' + calHtml(save.day, '天') +
      '<div class="hk-ph-l"><div class="display hk-ph-title">' + ic('sun') + '早晨</div>' +
      '<div class="hk-ph-sub"><span>' + esc(titleOf(s)) + '</span>' + starsHtml(s) + '</div></div>' +
      '<div class="hk-ph-r">' + cashPill() + '</div></header>';
    if (ev) {
      h += '<section class="card hk-news"><div class="hk-news-mast"><span class="display hk-news-name">巷口日报</span><span class="hk-news-no">第 <b class="num">' + save.day + '</b> 期</span></div>' +
        '<div class="hk-news-body"><div class="hk-news-ic"><span>' + esc(ev.icon) + '</span></div><div class="hk-news-tx"><div class="hk-news-kick">今日头条</div><div class="hk-news-h display">' + esc(ev.name) + '</div><div class="hk-news-p">' + esc(ev.desc) + '</div></div></div>' +
        '<div class="hk-chips hk-news-chips">' + effChipsHtml(ev) + '</div></section>';
    }
    h += '<section class="card hk-sec hk-goals"><div class="hk-sec-h display">' + ic('target') + '今日目标</div>';
    if (!save.today.goals.length) h += '<p class="hk-muted">今天没有目标，随心营业。</p>';
    save.today.goals.forEach(function (g) {
      h += '<div class="hk-goal-row"><span class="hk-goal-ic">' + goalIc(g.type) + '</span><span class="hk-goal-tx">' + esc(g.text) + '</span><span class="hk-goal-rw num">+' + money(g.reward) + '</span></div>';
    });
    h += '</section>';
    h += rivalHtml();
    h += '<section class="card hk-sec"><div class="hk-sec-h display">' + ic('menu') + '今日菜单 <span class="chip num">' + save.menu.length + '/' + upgVal('menuSlots') + '</span></div><p class="hk-muted">点一下上架 / 下架。至少要有 1 道食物；饮品可选。</p>' + menuListHtml(true) + '</section>';
    h += '</div><footer class="hk-foot"><div class="hk-foot-in hk-foot-2"><button class="btn" data-act="to-hub">' + ic('shop') + '经营中心</button><button class="btn btn-primary hk-big is-cta" data-act="open"' + (menuFoods().length ? '' : ' disabled') + '>开门营业' + ic('next') + '</button></div></footer>';
    setScreen(h, 'is-page');
  }

  function menuListHtml(compact) {
    var slots = upgVal('menuSlots');
    var list = save.unlocked.map(function (id) { return REC[id]; }).filter(Boolean);
    var groups = [['食物', list.filter(function (r) { return !isDrink(r); })], ['饮品', list.filter(isDrink)]];
    var h = '';
    groups.forEach(function (g) {
      if (!g[1].length) return;
      h += '<div class="hk-menu-grp">' + g[0] + '</div><div class="hk-menu-list' + (compact ? ' is-compact' : '') + '">';
      g[1].forEach(function (r) {
        var on = save.menu.indexOf(r.id) >= 0;
        var lv = mLevel(r.id), c = mCount(r.id), next = MASTERY[lv + 1];
        var dis = !on && save.menu.length >= slots;
        h += '<button class="hk-menu-item' + (on ? ' is-on' : '') + (dis ? ' is-full' : '') + (ui.justMenu === r.id ? ' is-just' : '') + '" data-act="menu-toggle" data-id="' + esc(r.id) + '" aria-pressed="' + on + '">' +
          '<span class="hk-mi-ic">' + esc(r.icon) + '</span>' +
          '<span class="hk-mi-main"><span class="hk-mi-nm">' + esc(r.name) + '</span><span class="hk-mi-sub">' + (staffCanMake(r) === false ? '<b class="hk-mi-hand">需亲手做</b> · ' : '') + '熟练 Lv' + lv + (next != null ? ' <span class="num">(' + c + '/' + next + ')</span>' : ' 满') + (r.equip && !hasEquip(r.equip) && EQ[r.equip] ? ' · 缺' + esc(EQ[r.equip].name) : '') + '</span></span>' +
          '<span class="hk-mi-price num">' + money(dishPrice(r.id)) + '</span><span class="hk-mi-check">' + (on ? ic('check') : '') + '</span></button>';
      });
      h += '</div>';
    });
    return h;
  }
  // 已雇有对应岗位（厨师/水吧）但等级不够做这道菜时返回 false；没有对应岗位返回 null
  function staffCanMake(r) {
    var role = isDrink(r) ? 'barista' : 'chef', any = false, ok = false;
    save.staff.forEach(function (s) { var t = stType(s); if (t && t.role === role) { any = true; if (num(stLevel(s).maxTier, 1) >= (r.tier || 1)) ok = true; } });
    return any ? ok : null;
  }
  function toggleMenu(rid) {
    if (!REC[rid] || save.unlocked.indexOf(rid) < 0) return;
    var i = save.menu.indexOf(rid);
    if (i >= 0) {
      if (!isDrink(REC[rid]) && menuFoods().length <= 1) { toast('至少要上架 1 道食物'); return; }
      save.menu.splice(i, 1);
    } else {
      if (save.menu.length >= upgVal('menuSlots')) { toast('菜单位满了，先下架一道或升级餐牌'); return; }
      save.menu.push(rid);
    }
    sfx('tap'); persist(); rerender();
  }

  // ================================================================
  // 营业：模拟
  // ================================================================
  var uidc = 1;
  function openShop() {
    if (!menuFoods().length) { toast('至少要上架 1 道食物'); return; }
    if (!save.today) genToday();
    var ev = EVT[save.today.eventId] || null;
    var eff = effOf(ev);
    var ra = save.today.rival;
    if (ra && !ra.countered && !(save.rival && save.rival.acquired)) {
      if (ra.type === 'promo') eff.spawnMul *= 0.75;
      if (ra.type === 'pricewar') eff.priceMul *= 0.9;
      if (ra.type === 'smear') { save.rep = Math.max(0, save.rep - (ra.rep | 0)); toast('📉 差评发酵，口碑 −' + ra.rep, 'bad'); }
      if (ra.type === 'poach') {
        var pi = -1; save.staff.forEach(function (x, k) { if (x.uid === ra.staffUid) pi = k; });
        if (pi >= 0) { var gone = save.staff.splice(pi, 1)[0]; toast('💼 ' + gone.name + ' 被' + save.rival.name + '挖走了……', 'bad'); }
      }
      ra.countered = true; // 只结算一次
    }
    var st = stars();
    run = {
      t: 0, len: DAYLEN, ev: ev, eff: eff, token: {},
      spawnT: 1.5, delT: rnd(6, 12),
      tables: new Array(upgVal('tables')).fill(null), dirty: new Array(upgVal('tables')).fill(0), cleaning: new Array(upgVal('tables')).fill(null),
      queue: [], parties: [], tickets: [], nextNo: 1,
      staff: save.staff.map(function (s) { return { s: s, uid: s.uid, task: null }; }),
      specials: [], cooking: null, closing: false, lastCall: false, ending: false,
      startStars: st, startRep: save.rep,
      mStart: {},
      td: { dineIncome: 0, tips: 0, delIncome: 0, delFee: 0, income: 0, served: 0, angry: 0, perfect: 0, deliveries: 0, late: 0, rep: 0, cost: 0, dishes: 0 }
    };
    RECIPES.forEach(function (r) { run.mStart[r.id] = mLevel(r.id); });
    if (eff.critic) { var cc = specialCust('critic'); if (cc) run.specials.push({ cust: cc, at: rnd(0.15, 0.5) * DAYLEN, tag: '食评家' }); }
    if (eff.influencer) { var ic = specialCust('influencer'); if (ic) run.specials.push({ cust: ic, at: rnd(0.2, 0.55) * DAYLEN, tag: '网红' }); }
    phase = 'biz'; paused = false; scene('biz');
    buildBiz();
    startLoop();
    sfx('ding');
  }
  function drainMul() { return 1 - clamp(roleBonus('waiter'), 0, 0.6); }

  function spawnInterval() {
    return num(C.baseSpawnInterval, 10) / flowMul() / Math.max(0.05, run.eff.spawnMul) * rnd(0.6, 1.4);
  }
  function freeTable() { for (var i = 0; i < run.tables.length; i++) if (!run.tables[i] && !run.dirty[i]) return i; return -1; }
  function makeParty(cust, tag) {
    var g = cust.group || [1, 1];
    var size = clamp(rint(g[0] || 1, g[1] || g[0] || 1), 1, 4);
    var icons = []; for (var i = 0; i < size; i++) icons.push(pick(cust.icons && cust.icons.length ? cust.icons : ['🙂']));
    var pMax = num(cust.patience, 40) * upgVal('patience') * run.eff.patienceMul;
    var seeds = icons.map(function () { return rint(1, 999999); });
    return { seeds: seeds, id: uidc++, cust: cust, icons: icons, size: size, pMax: pMax, pLeft: pMax, state: 'queue', table: -1, ticket: null, claimed: null, sat: 0, eatT: 0, eatDur: 0, leaveT: 0, tag: tag || '', dishes: null };
  }
  function trySpawn(cust, tag) {
    if (!cust) {
      var st = stars();
      var pool = CUSTOMERS.filter(function (c) { return c.weight > 0 && (c.minStars || 0) <= st; });
      if (!pool.length) pool = CUSTOMERS.filter(function (c) { return c.weight > 0; });
      if (!pool.length) pool = CUSTOMERS;
      if (!pool.length) return;
      cust = wpick(pool, function (c) { return num(c.weight, 1); });
    }
    var fi = freeTable();
    if (fi < 0 && run.queue.length >= 2 && !tag) return;
    var p = makeParty(cust, tag);
    run.parties.push(p);
    if (fi >= 0) seat(p, fi);
    else if (tag) run.queue.unshift(p); else run.queue.push(p);
    if (tag) toast((tag === '网红' ? '📸 ' : '🧐 ') + tag + '到店了！好好招呼', 'gold');
  }
  function seat(p, i) { p.table = i; p.state = 'order'; p.pLeft = p.pMax; run.tables[i] = p; }
  function seatQueue() {
    while (run.queue.length) {
      var fi = freeTable(); if (fi < 0) return;
      var p = run.queue.shift();
      seat(p, fi);
    }
  }
  function pickOrderFor(cust) {
    var budget = num(cust.budget, 40) * num(cityOf().priceMul, 1);
    var foods = menuFoods(), drinks = menuDrinks();
    if (!foods.length) foods = save.unlocked.filter(function (id) { return !isDrink(REC[id]); });
    var out = [];
    if (foods.length) {
      var aff = foods.filter(function (id) { return dishPrice(id) <= budget; });
      var f = aff.length ? (cust.luxury ? wpick(aff, function (id) { return Math.pow(dishPrice(id), 2); }) : pick(aff)) : foods.slice().sort(function (a, b) { return dishPrice(a) - dishPrice(b); })[0];
      out.push(f);
      budget -= dishPrice(f);
    }
    if (drinks.length && Math.random() < num(cust.drinkChance, 0.5)) {
      var ad = drinks.filter(function (id) { return dishPrice(id) <= budget; });
      if (ad.length) out.push(cust.luxury ? wpick(ad, function (id) { return Math.pow(dishPrice(id), 2); }) : pick(ad));
      else if (!out.length) out.push(drinks.slice().sort(function (a, b) { return dishPrice(a) - dishPrice(b); })[0]);
    }
    return out;
  }
  function makeItems(rids) { return rids.map(function (rid) { return { uid: uidc++, rid: rid, st: 'todo', by: null, prog: 0, dur: 1, q: 0, grade: null }; }); }
  function releaseClaim(obj) {
    run.staff.forEach(function (w) { if (w.task && (w.task.p === obj || w.task.ticket === obj)) w.task = null; });
    if (obj) obj.claimed = null;
  }
  function takeOrder(p, by) {
    if (!run || p.state !== 'order') return;
    if (!by) releaseClaim(p);
    var rids = [];
    for (var i = 0; i < p.size; i++) rids = rids.concat(pickOrderFor(p.cust));
    var t = { id: uidc++, kind: 'dine', no: run.nextNo++, party: p, table: p.table, items: makeItems(rids), claimed: null };
    run.tickets.push(t);
    p.ticket = t; p.state = 'wait'; p.pLeft = p.pMax; p.claimed = null;
    sfx('order');
  }
  function ready(t) { return t && t.items.length && t.items.every(function (i) { return i.st === 'done'; }); }
  function removeTicket(t) {
    var i = run.tickets.indexOf(t); if (i >= 0) run.tickets.splice(i, 1);
    run.staff.forEach(function (w) { if (w.task && (w.task.ticket === t)) w.task = null; });
  }
  function serve(p, by) {
    if (!run || p.state !== 'wait' || !ready(p.ticket)) return;
    if (!by) releaseClaim(p);
    var t = p.ticket, q = 0;
    t.items.forEach(function (i) { q += i.q; });
    q /= t.items.length;
    var sat = 0.6 * q + 0.4 * clamp(p.pLeft / p.pMax, 0, 1);
    if (q < num(p.cust.picky, 0)) sat -= 0.15;
    p.sat = clamp(sat, 0, 1);
    p.dishes = t.items.map(function (i) { return i.rid; });
    removeTicket(t);
    p.ticket = null; p.state = 'eat'; p.eatT = 0; p.eatDur = 5 + 1.5 * p.size; p.claimed = null;
    sfx('done');
  }
  function collect(p, by, auto) {
    if (!run || (p.state !== 'pay' && p.state !== 'eat')) return;
    if (!by) releaseClaim(p);
    var pay = 0;
    (p.dishes || []).forEach(function (rid) { pay += dishPrice(rid); });
    pay *= run.eff.priceMul;
    var tip = auto ? 0 : pay * (num(p.cust.tipRate, 0) + roleBonus('cashier')) * (p.sat > 0.6 ? p.sat * 2 : 0);
    pay = Math.round(pay); tip = Math.round(tip);
    save.money += pay + tip;
    run.td.dineIncome += pay; run.td.tips += tip; run.td.income += pay + tip;
    run.td.served += p.size; save.stats.served += p.size;
    var rd = Math.round((p.sat - 0.45) * 12 * num(p.cust.repImpact, 1) * upgVal('repGain') * p.size);
    if (auto) rd = Math.min(rd, -1);
    addRep(rd);
    p.state = 'leave'; p.leaveT = 0.9; p.claimed = null;
    if (!run.ending) {
      var te = V.tableEls && V.tableEls[p.table];
      floatText(te, '+' + money(pay), 'is-money');
      if (tip > 0) floatText(te, '小费 +' + money(tip), 'is-tip', 10, 280);
      if (rd) floatText(te, (rd > 0 ? '+' : '') + rd + ' 口碑', rd > 0 ? 'is-rep' : 'is-bad', 20, 560);
      flyCoin(te, V.cash);
      sfx('coin');
    }
  }
  function addRep(n) {
    if (!n) return;
    var before = stars();
    save.rep = Math.max(0, save.rep + n);
    run && (run.td.rep += n);
    var after = stars();
    if (run && !run.ending && after !== before) {
      if (after > before) { toast('⭐ 口碑升到 ' + after + ' 星！' + titleOf(after), 'gold'); sfx('perfect'); }
      else toast('口碑跌到 ' + after + ' 星……', 'bad');
    }
  }
  function angryLeave(p) {
    if (p.state === 'queue') { var qi = run.queue.indexOf(p); if (qi >= 0) run.queue.splice(qi, 1); }
    releaseClaim(p);
    if (p.ticket) { removeTicket(p.ticket); p.ticket = null; }
    var rd = -Math.round((p.table < 0 ? 3 : 6) * num(p.cust.repImpact, 1));
    addRep(rd);
    run.td.angry++; save.stats.angry++;
    var wasQueue = p.table < 0;
    p.state = 'leave'; p.angry = true; p.leaveT = 1.3;
    var target = wasQueue ? V.queue : (V.tableEls && V.tableEls[p.table]);
    if (wasQueue) removeParty(p);
    floatText(target, '😡 ' + rd + ' 口碑', 'is-bad');
    sfx('angry');
  }
  function removeParty(p) {
    var i = run.parties.indexOf(p); if (i >= 0) run.parties.splice(i, 1);
    if (p.table >= 0 && run.tables[p.table] === p) { run.tables[p.table] = null; if (p.dishes && p.dishes.length) run.dirty[p.table] = 1; }
    var qi = run.queue.indexOf(p); if (qi >= 0) run.queue.splice(qi, 1);
  }
  function finishItem(it, q, grade) {
    it.st = 'done'; it.q = clamp(q, 0, 1); it.grade = grade || gradeOf(it.q); it.by = null;
    var r = REC[it.rid];
    save.mastery[it.rid] = mCount(it.rid) + 1;
    run.td.cost += num(r.cost, 0); run.td.dishes++;
  }

  // ---- 外卖 ----
  function newDelivery() {
    var foods = menuFoods(), drinks = menuDrinks();
    if (!foods.length) return;
    var own = PLATFORMS.filter(function (x) { return save.platforms.indexOf(x.id) >= 0; });
    var plat = own.length ? wpick(own, function (x) { return num(x.rate, 1); }) : PLATFORMS[0];
    var n = rint(1, 3 + upgVal('deliverySize')), rids = [pick(foods)];
    for (var i = 1; i < n; i++) rids.push(drinks.length && Math.random() < 0.45 ? pick(drinks) : pick(foods));
    var dl = DELIV.deadline || [70, 100];
    var tMax = rnd(dl[0] || 70, dl[1] || dl[0] || 100) * upgVal('deliveryTime');
    var t = { plat: plat.id, id: uidc++, kind: 'delivery', no: run.nextNo++, items: makeItems(rids), tMax: tMax, tLeft: tMax, packed: false, packing: null, claimed: null };
    run.tickets.push(t);
    save.dstats.orders++;
    sfx('phone');
    if (V.fab) { V.fab.classList.remove('is-ring'); void V.fab.offsetWidth; V.fab.classList.add('is-ring'); }
  }
  function deliveryRateMul() {
    var rs = 0; PLATFORMS.forEach(function (x) { if (save.platforms.indexOf(x.id) >= 0) rs += num(x.rate, 1); });
    return Math.max(0.3, rs) * upgVal('deliveryRate') * (1 + 0.1 * stars());
  }
  function sendDelivery(t) {
    if (!run || !t.packed || run.tickets.indexOf(t) < 0) return;
    var price = 0, q = 0;
    t.items.forEach(function (i) { price += dishPrice(i.rid); q += i.q; });
    q /= t.items.length;
    price = Math.round(price * run.eff.priceMul * num(DELIV.priceMul, 1));
    var fee = Math.round(price * num((PLAT[t.plat] || {}).fee, num(DELIV.platformFee, 0)));
    save.money += price - fee;
    run.td.delIncome += price; run.td.delFee += fee; run.td.income += price - fee; run.td.deliveries++;
    save.stats.delivered++; save.dstats.delivered++; save.dstats.income += price - fee;
    var sat = 0.6 * q + 0.4 * clamp(t.tLeft / t.tMax, 0, 1);
    var rd = Math.round((sat - 0.45) * 12 * upgVal('repGain'));
    addRep(rd);
    removeTicket(t);
    if (!run.ending) {
      floatText(V.fab && !V.fab.hidden ? V.fab : V.cash, '🛵 +' + money(price - fee), 'is-money');
      if (rd) floatText(V.fab && !V.fab.hidden ? V.fab : V.cash, (rd > 0 ? '+' : '') + rd + ' 口碑', rd > 0 ? 'is-rep' : 'is-bad', 0, 400);
      sfx('coin');
    }
  }
  function expireDelivery(t) {
    removeTicket(t);
    addRep(-4);
    run.td.late++; save.dstats.late++;
    toast('🛵 外卖 No.' + pad3(t.no) + ' 超时取消 −4 口碑', 'bad');
    sfx('angry');
  }

  // ---- 员工 AI ----
  function startTask(w, kind, obj, dur, extra) {
    w.task = Object.assign({ kind: kind, t: 0, dur: Math.max(0.2, dur) }, extra || {});
    if (kind === 'order' || kind === 'serve' || kind === 'collect') { w.task.p = obj; obj.claimed = w.uid; }
    if (kind === 'pack') { w.task.ticket = obj; obj.packing = w.uid; }
  }
  function staffThink(w) {
    var t = stType(w.s), L = stLevel(w.s), sp = Math.max(0.1, num(L.speed, 1)), role = t.role, i, p;
    if (role === 'waiter') {
      for (i = 0; i < run.parties.length; i++) { p = run.parties[i]; if (p.state === 'wait' && !p.claimed && ready(p.ticket)) return startTask(w, 'serve', p, 2.5 / sp); }
      for (i = 0; i < run.parties.length; i++) { p = run.parties[i]; if (p.state === 'order' && !p.claimed) return startTask(w, 'order', p, 2.5 / sp); }
      for (i = 0; i < run.dirty.length; i++) if (run.dirty[i] && !run.cleaning[i]) { run.cleaning[i] = { by: w.uid, t: 0, dur: 2.2 / sp }; w.task = { kind: 'clean', table: i, t: 0, dur: 2.2 / sp }; return; }
    } else if (role === 'chef' || role === 'barista') {
      var wantDrink = role === 'barista', maxT = num(L.maxTier, 1);
      for (i = 0; i < run.tickets.length; i++) {
        var tk = run.tickets[i];
        for (var j = 0; j < tk.items.length; j++) {
          var it = tk.items[j]; if (it.st !== 'todo') continue;
          var r = REC[it.rid]; if (isDrink(r) !== wantDrink || (r.tier || 1) > maxT) continue;
          it.st = 'staff'; it.by = w.uid; it.prog = 0;
          it.dur = Math.max(0.5, num(r.chefTime, 8) / (sp * upgVal('chefSpeed')));
          w.task = { kind: 'cook', item: it, ticket: tk, t: 0, dur: it.dur };
          return;
        }
      }
    } else if (role === 'cashier') {
      for (i = 0; i < run.parties.length; i++) { p = run.parties[i]; if (p.state === 'pay' && !p.claimed) return startTask(w, 'collect', p, 1.5 / sp); }
    } else if (role === 'packer') {
      for (i = 0; i < run.tickets.length; i++) { var d = run.tickets[i]; if (d.kind === 'delivery' && !d.packed && !d.packing && ready(d)) return startTask(w, 'pack', d, 3 / sp); }
    }
  }
  function staffDone(w) {
    var tk = w.task; w.task = null;
    var L = stLevel(w.s);
    switch (tk.kind) {
      case 'order': tk.p.claimed = null; if (tk.p.state === 'order') takeOrder(tk.p, w); break;
      case 'serve': tk.p.claimed = null; if (tk.p.state === 'wait') serve(tk.p, w); break;
      case 'collect': tk.p.claimed = null; if (tk.p.state === 'pay') collect(tk.p, w); break;
      case 'cook':
        if (tk.item.st === 'staff' && tk.item.by === w.uid && run.tickets.indexOf(tk.ticket) >= 0)
          finishItem(tk.item, clamp(num(L.quality, 0.5) + rnd(-0.06, 0.06), 0.05, 1));
        break;
      case 'clean':
        finishClean(tk.table); break;
      case 'slack':
        w.slackCd = rnd(40, 90); break;
      case 'pack':
        tk.ticket.packing = null;
        if (run.tickets.indexOf(tk.ticket) >= 0) { tk.ticket.packed = true; sendDelivery(tk.ticket); }
        break;
    }
  }
  function finishClean(i) {
    if (!run) return;
    run.dirty[i] = 0; run.cleaning[i] = null;
    if (!run.ending && V.tableEls && V.tableEls[i]) { floatText(V.tableEls[i], '✨ 干净了', 'is-info'); sfx('clean'); }
  }
  function playerClean(i) {
    if (!run.dirty[i] || run.cleaning[i]) return;
    run.cleaning[i] = { by: 'player', t: 0, dur: 0.9 };
    sfx('tap');
  }
  function slackChance(w) { return clamp(0.45 - 0.1 * (w.s.level | 0) - 0.15 * (w.caught | 0), 0.05, 0.45); }
  function catchSlacker(uid) {
    var w = null; run.staff.forEach(function (x) { if (x.uid === +uid) w = x; });
    if (!w || !w.task || w.task.kind !== 'slack') return;
    w.task = null; w.caught = (w.caught | 0) + 1; w.slackCd = rnd(60, 120);
    run.td.caught = (run.td.caught | 0) + 1;
    sfx('catch');
    var c = V.staffEls && V.staffEls.filter(function (e) { return e._w === w; })[0];
    floatText(c, '抓到！' + w.s.name + ' 回去干活', 'is-rep');
  }
  function simStaff(dt) {
    run.cleaning.forEach(function (c, i) { if (c && c.by === 'player') { c.t += dt; if (c.t >= c.dur) finishClean(i); } });
    run.staff.forEach(function (w) {
      if (w.slackCd == null) w.slackCd = rnd(30, 80);
      if (!w.task && !run.closing) {
        w.slackCd -= dt;
        if (w.slackCd <= 0) {
          if (Math.random() < slackChance(w)) { w.task = { kind: 'slack', t: 0, dur: rnd(10, 18), msg: pick(['偷偷刷手机', '躲后巷叹烟', '靠墙打瞌睡', '同隔篱倾偈', '偷食菠萝包']) }; return; }
          w.slackCd = rnd(30, 80);
        }
      }
      if (w.task) {
        w.task.t += dt;
        if (w.task.kind === 'cook') w.task.item.prog = w.task.t;
        if (w.task.t >= w.task.dur) staffDone(w);
        return;
      }
      staffThink(w);
    });
  }

  function sim(dt) {
    var r = run;
    r.t += dt;
    var remain = r.len - r.t;
    if (remain > 15) {
      r.spawnT -= dt;
      if (r.spawnT <= 0) { trySpawn(); r.spawnT = spawnInterval(); }
      r.specials.forEach(function (s) { if (!s.done && r.t >= s.at) { s.done = true; trySpawn(s.cust, s.tag); } });
    } else if (!r.lastCall && remain > 0) { r.lastCall = true; toast('⏰ 快打烊了，不再接新客'); }
    if (save.delivery && remain > 20) {
      r.delT -= dt;
      if (r.delT <= 0) { newDelivery(); r.delT = num(DELIV.baseInterval, 22) / deliveryRateMul() / Math.max(0.05, r.eff.deliveryMul) * rnd(0.6, 1.4); }
    }
    seatQueue();
    var drain = drainMul();
    r.parties.slice().forEach(function (p) {
      switch (p.state) {
        case 'queue': case 'order': case 'wait':
          p.pLeft -= dt * drain; if (p.pLeft <= 0) angryLeave(p); break;
        case 'eat':
          p.eatT += dt; if (p.eatT >= p.eatDur) { p.state = 'pay'; p.pLeft = p.pMax; if (!r.ending) sfx('ding'); } break;
        case 'pay':
          p.pLeft -= dt * drain * 0.5; if (p.pLeft <= 0) collect(p, null, true); break;
        case 'leave':
          p.leaveT -= dt; if (p.leaveT <= 0) removeParty(p); break;
      }
    });
    r.tickets.slice().forEach(function (t) {
      if (t.kind !== 'delivery') return;
      t.tLeft -= dt; if (t.tLeft <= 0) expireDelivery(t);
    });
    simStaff(dt);
    if (r.t >= r.len) {
      if (!r.closing) {
        r.closing = true;
        // 门口排队的客人礼貌请走（不扣口碑）
        r.queue.slice().forEach(function (p) { removeParty(p); });
        toast('🔒 打烊时间到！不再接新客，招呼完店里的客人就收工');
      }
      if ((!r.cooking && closingLeft(r) === 0) || r.t > r.len + 240) endDay(false);
    }
  }

  function closingLeft(r) {
    var n = 0;
    r.parties.forEach(function (p) { if (p.state !== 'leave' && p.table >= 0) n++; });
    r.tickets.forEach(function (t) { if (t.kind === 'delivery') n++; });
    return n;
  }
  // ---- 玩家亲手做 ----
  function findTicket(id) { id = +id; for (var i = 0; i < run.tickets.length; i++) if (run.tickets[i].id === id) return run.tickets[i]; return null; }
  function playerCook(tid, uid) {
    var t = findTicket(tid); if (!t) return;
    var it = null; t.items.forEach(function (x) { if (x.uid === +uid) it = x; });
    if (!it) return;
    if (it.st === 'staff') { toast('员工正在做这道'); return; }
    if (it.st !== 'todo') return;
    if (run.cooking) { toast('一次只能亲手做一道菜'); return; }
    var recipe = REC[it.rid];
    it.st = 'player'; it.by = null;
    var token = run.token;
    run.cooking = { item: it, ticket: t };
    closePhone();
    var body = openCookSheet(recipe.icon + ' ' + recipe.name, t.kind === 'delivery' ? '🛵 外卖单' : (t.table + 1) + '号台');
    var p;
    try { p = Promise.resolve(MG().runRecipe(body, recipe, { ease: upgVal('ease'), title: recipe.name })); }
    catch (e) { p = Promise.resolve(null); }
    p.catch(function () { return null; }).then(function (res) {
      if (!run || run.token !== token) return;
      run.cooking = null;
      closeCook();
      if (run.tickets.indexOf(t) < 0) { if (res) toast('这张单已经取消了……'); return; }
      if (!res || typeof res.score !== 'number') { it.st = 'todo'; return; }
      var g = res.grade || gradeOf(res.score);
      finishItem(it, res.score, g);
      var li = V.rail && V.rail.querySelector('[data-uid="' + it.uid + '"]');
      if (g === 'S') {
        run.td.perfect++; save.stats.perfect++;
        goldFlash('S 完美出品！'); sfx('perfect');
      } else sfx('done');
      floatText(li || V.rail, recipe.icon + ' ' + g, g === 'S' ? 'is-gold' : 'is-rep');
    });
  }
  function playerPack(tid) {
    var t = findTicket(tid); if (!t || t.kind !== 'delivery' || t.packed || t.packing || !ready(t)) return;
    if (run.cooking) { toast('手上还有活，先做完'); return; }
    t.packing = 'player';
    var token = run.token;
    run.cooking = { pack: t };
    closePhone();
    var body = openCookSheet('🛍️ 打包外卖', 'No.' + pad3(t.no));
    var p;
    try { p = Promise.resolve(MG().runStep(body, PACK_STEP, { ease: upgVal('ease') })); }
    catch (e) { p = Promise.resolve(1); }
    p.catch(function () { return 0.5; }).then(function (res) {
      if (!run || run.token !== token) return;
      run.cooking = null;
      closeCook();
      t.packing = null;
      if (run.tickets.indexOf(t) < 0) return;
      if (res == null) return; // 放弃打包：保持未打包，可再打包或交给打包员
      t.packed = true; sfx('done');
      toast('📦 打包好了，按「派送」出发');
    });
  }
  function openCookSheet(title, sub) {
    duck(true);
    closeCook(true);
    var root = V.root || app.firstChild;
    var dim = el('div', 'hk-cook-dim');
    var wrap = el('div', 'hk-cook');
    // 菜名在小游戏的标题里已经有了，这里只留「哪张台」和提醒
    wrap.innerHTML = '<div class="sheet hk-cook-sheet" role="dialog" aria-label="亲手做：' + esc(title) + '"><div class="hk-cook-head"><span class="chip hk-cook-where">' + esc(sub) + '</span><span class="hk-cook-hint">' + ic('clock') + '时间不停，留意上面的客人！</span></div><div class="hk-cook-body"></div></div>';
    root.appendChild(dim); root.appendChild(wrap);
    V.cook = { dim: dim, wrap: wrap };
    fitCookSheet();
    return wrap.querySelector('.hk-cook-body');
  }
  // 手机竖屏：弹层尽量不盖住餐厅区里可见卡座的耐心环（桌多/屏矮时压低弹层，最低 400px）
  function fitCookSheet() {
    if (!V.cook) return;
    var sheet = V.cook.wrap.querySelector('.hk-cook-sheet');
    if (window.innerWidth >= 900) {   // 电脑：弹层正好盖住右边的出菜单栏，左边的餐厅照常看得见、点得到
      var side = V.root && V.root.querySelector('.hk-side');
      sheet.style.height = side ? Math.round(side.getBoundingClientRect().height) + 'px' : '';
      return;
    }
    if (!V.tablesWrap) return;
    var vh = window.innerHeight, hall = V.tablesWrap.getBoundingClientRect(), low = 0;
    V.tableEls.forEach(function (te) {
      var r = te.getBoundingClientRect();
      if (r.top >= hall.top - 4 && r.top < hall.bottom) low = Math.max(low, r.top + r.height * 0.36 + 2);
    });
    var def = Math.min(Math.max(vh * 0.62, 480), vh * 0.94);
    var h = Math.round(clamp(vh - low - 6, Math.min(400, def), def));
    sheet.style.height = h + 'px';
  }
  function closeCook(force) {
    if (!V.cook) return;
    duck(false);
    if (force) { try { if (MG() && MG().cancel) MG().cancel(); } catch (e) { } var b = V.cook.wrap.querySelector('.hk-cook-body'); if (b) b.innerHTML = ''; }
    V.cook.dim.remove(); V.cook.wrap.remove(); V.cook = null;
  }

  // ---- 打烊 ----
  function endDay(forced) {
    if (!run || run.ending) return;
    var r = run;
    r.ending = true;
    if (r.cooking) { closeCook(true); r.cooking = null; }
    r.parties.slice().forEach(function (p) {
      if (p.state === 'wait' && ready(p.ticket)) serve(p, { uid: 0 });
      if (p.state === 'eat' || p.state === 'pay') collect(p, { uid: 0 });
    });
    r.tickets.slice().forEach(function (t) { if (t.kind === 'delivery' && t.packed) sendDelivery(t); });
    stopLoop();
    var td = r.td;
    var wages = totalWages(), rent = rentToday(), cost = Math.round(td.cost);
    save.money -= wages + rent + cost;
    var goals = (save.today ? save.today.goals : []).map(function (g) { var st = goalState(g, td, true); return { g: g, done: st.done, cur: st.cur }; });
    var goalReward = 0;
    goals.forEach(function (x) { if (x.done) goalReward += x.g.reward; });
    save.money += goalReward;
    // 分店分红（按分店数 & 店长等级，随经营天数慢慢增长）
    var branchRows = save.branches.map(function (b) { var inc = branchIncome(b); b.days = (b.days | 0) + 1; b.total = (b.total || 0) + inc; return { city: CITY[b.city], inc: inc }; });
    var branchInc = 0; branchRows.forEach(function (x) { branchInc += x.inc; });
    save.money += branchInc;
    save.stats.branchEarned = (save.stats.branchEarned || 0) + branchInc;
    save.recent.push(Math.round(td.income - wages - rent - cost));
    save.curDays = (save.curDays | 0) + 1;
    if (save.recent.length > 5) save.recent.shift();
    save.stats.days++;
    save.stats.earned += Math.round(td.income);
    var achs = checkAchievements(false);
    var ups = [];
    RECIPES.forEach(function (rc) { var a = r.mStart[rc.id] || 0, b = mLevel(rc.id); if (b > a) ups.push({ r: rc, lv: b }); });
    ui.settle = {
      day: save.day, td: td, wages: wages, rent: rent, cost: cost, goals: goals, goalReward: goalReward, achs: achs, ups: ups,
      starsBefore: r.startStars, starsAfter: stars(), repDelta: save.rep - r.startRep, forced: forced,
      branchRows: branchRows, branchInc: branchInc, won: false
    };
    if (!save.won && cityOf().capital && stars() >= CHAIN.capitalStars && save.branches.length >= CHAIN.branches) { save.won = true; ui.settle.won = true; }
    save.day++;
    save.storeDay = (save.storeDay || 1) + 1;
    save.today = null;
    save.phase = 'hub';
    persist();
    run.token = null;
    run = null; paused = false; mgPause(false);
    phase = 'settle';
    fx.querySelectorAll('.hk-toast').forEach(function (n) { n.remove(); });
    renderSettle();
    sfx('close');
  }

  // ================================================================
  // 营业：界面（一次构建，逐帧增量更新）
  // ================================================================
  function buildBiz() {
    var ev = run.ev;
    var n = run.tables.length;
    var colsM = n <= 4 ? 2 : n <= 6 ? 3 : 4;
    var colsD = n <= 4 ? 2 : n <= 6 ? 3 : 4;
    var doorArt = '', clockArt = '';
    try { if (window.Art) { doorArt = window.Art.door(); clockArt = window.Art.wallClock(); } } catch (e) { }
    var h = '<div class="hk-biz" data-time="day">' +
      '<header class="hk-hud">' +
      '<div class="hk-hud-row">' +
      '<div class="hk-day display">第<span class="num">' + save.day + '</span>天' + (ev ? ' <span class="hk-day-ev" title="' + esc(ev.name) + '">' + esc(ev.icon) + '</span>' : '') + '</div>' +
      '<div class="hk-timer" role="timer" style="--lc:' + clamp(1 - 15 / run.len, 0, 1).toFixed(3) + '"><div class="hk-timer-track"><span class="hk-timer-bar"><i class="hk-timer-fill"></i></span><span class="hk-timer-run"><span class="hk-timer-knob">' + ic('sun') + ic('moon') + '</span></span></div><span class="hk-timer-txt num"></span></div>' +
      '<button class="hk-icon-btn" data-act="mute" aria-label="静音">' + audioIcon() + '</button>' +
      '<button class="hk-icon-btn" data-act="pause" aria-label="暂停">' + (ic('pause') || '⏸') + '</button>' +
      '</div>' +
      '<div class="hk-hud-row hk-hud-row2">' +
      '<div class="hk-cash">' + ic('coin') + '<span class="num hk-cash-n"></span></div>' +
      '<div class="hk-rep"><span class="hk-stars"></span><span class="hk-rep-bar"><i></i></span></div>' +
      '<div class="hk-goalbar"></div>' +
      '</div></header>' +
      '<div class="hk-main">' +
      '<section class="hk-hall">' +
      '<div class="hk-wall"><div class="hk-door"><span class="hk-door-art" aria-hidden="true">' + (doorArt || '🚪') + '<i class="hk-door-bell">' + ic('bell') + '</i></span><div class="hk-queue"></div></div>' +
      '<div class="hk-wall-deco" aria-hidden="true"><span class="hk-wallmenu"><i></i><i></i><i></i></span><span class="hk-wallclock">' + clockArt + '</span></div>' +
      '<div class="hk-sign display">巷口茶餐厅</div></div>' +
      '<div class="hk-tables" style="--cols-m:' + colsM + ';--cols-d:' + colsD + '" data-n="' + n + '"></div>' +
      '</section>' +
      '<section class="hk-side">' +
      '<div class="hk-rail-head"><span class="display hk-rail-title">' + ic('note') + '出菜单</span><span class="chip num hk-rail-count">0</span><span class="hk-rail-hint">点「亲手做」开工</span>' +
      '<button class="hk-fab" data-act="phone" aria-label="外卖订单"' + (save.delivery ? '' : ' hidden') + '>' + (ic('phone') || '📱') + '<b>外卖</b><span class="badge" hidden>0</span></button></div>' +
      '<div class="hk-rail"><div class="hk-rail-empty">暂时没有单。点客人的「点单」气泡接单</div></div>' +
      '<div class="hk-staffbar"></div>' +
      '</section></div>' +
      '</div>';
    var root = setScreen(h, 'is-biz');
    V.root = root;
    V.biz = root.querySelector('.hk-biz');
    V.hud = root.querySelector('.hk-hud');
    V.hall = root.querySelector('.hk-hall');
    V.timerFill = root.querySelector('.hk-timer-fill');
    V.timerRun = root.querySelector('.hk-timer-run');
    V.timerTxt = root.querySelector('.hk-timer-txt');
    V.timer = root.querySelector('.hk-timer');
    V.cash = root.querySelector('.hk-cash');
    V.cashN = root.querySelector('.hk-cash-n');
    V.stars = root.querySelector('.hk-stars');
    V.repBar = root.querySelector('.hk-rep-bar i');
    V.goalbar = root.querySelector('.hk-goalbar');
    V.queue = root.querySelector('.hk-queue');
    V.bell = root.querySelector('.hk-door-bell');
    V.clock = root.querySelector('.hk-wallclock');
    V.tablesWrap = root.querySelector('.hk-tables');
    V.rail = root.querySelector('.hk-rail');
    V.railEmpty = root.querySelector('.hk-rail-empty');
    V.railCount = root.querySelector('.hk-rail-count');
    V.staffbar = root.querySelector('.hk-staffbar');
    V.fab = root.querySelector('.hk-fab');
    V.fabBadge = V.fab.querySelector('.badge');
    V.slips = new Map();
    V.tableEls = [];
    V.notes = [];
    V.bubMax = colsM >= 4 ? 3 : colsM === 3 ? 4 : 5; // 气泡里最多显示几道菜（窄卡座少显示，余下用 +N）
    for (var i = 0; i < n; i++) {
      var t = el('div', 'hk-table is-empty');
      t.setAttribute('role', 'button'); t.tabIndex = 0;
      t.dataset.act = 'table'; t.dataset.i = i;
      t.style.setProperty('--k', i);
      t.innerHTML = '<div class="hk-shadow"></div><div class="hk-booth"></div><div class="hk-guests"></div><div class="hk-desk"><span class="hk-desk-in"></span><span class="hk-tno num">' + (i + 1) + '</span></div>' +
        '<i class="hk-tfx"></i><div class="hk-ring"><i></i></div><div class="hk-bubble" hidden></div><span class="hk-vip" hidden>' + ic('crown') + '</span>';
      t._guests = t.querySelector('.hk-guests'); t._desk = t.querySelector('.hk-desk-in');
      t._ring = t.querySelector('.hk-ring'); t._face = t._ring.firstChild; t._bubble = t.querySelector('.hk-bubble');
      t._tfx = t.querySelector('.hk-tfx'); t._vip = t.querySelector('.hk-vip');
      t._k = null;
      V.tablesWrap.appendChild(t); V.tableEls.push(t);
    }
    if (save.day <= 3) {
      var st = function (icn, a, b2) { return '<span class="hk-tip-step">' + ic(icn) + '<b>' + a + '</b><small>' + b2 + '</small></span>'; };
      V.tablesWrap.appendChild(el('div', 'hk-hall-tip', '<div class="hk-tip-steps">' + st('note', '点单', '点卡座的气泡') + '<i>›</i>' + st('chef', '亲手做', '点出菜单的菜') + '<i>›</i>' + st('cloche', '上菜', '做好后点卡座') + '<i>›</i>' + st('coin', '收钱', '吃完点卡座') + '</div><p>耐心环变红前要服务到，否则客人会生气走人！</p>'));
    }
    V.staffEls = [];
    if (!run.staff.length) V.staffbar.innerHTML = '<div class="hk-staff-none">还没有员工，今天全靠你自己！</div>';
    run.staff.forEach(function (w) {
      var tp = stType(w.s);
      var c = el('div', 'hk-staff-chip');
      c.dataset.act = 'staff'; c.dataset.uid = w.uid;
      c.innerHTML = '<span class="hk-sc-ic">' + (person(w.uid * 7919, tp.role, 'neutral', 34) || esc(tp.icon)) + '</span><span class="hk-sc-main"><span class="hk-sc-nm">' + esc(w.s.name) + '</span><span class="hk-sc-tx">待命</span></span><i class="hk-sc-prog"><b></b></i>';
      c._tx = c.querySelector('.hk-sc-tx'); c._bar = c.querySelector('.hk-sc-prog b'); c._k = null; c._w = w;
      V.staffbar.appendChild(c); V.staffEls.push(c);
    });
    V.last = {};
    updateBiz();
    // 提示条落在 HUD 下面，不挡住时间和现金
    try { fx.style.setProperty('--hud-h', Math.round(V.hud.getBoundingClientRect().bottom) + 'px'); } catch (e) { }
    // 开门：一块牌子落下来，一秒多后自己收走（不挡点击）
    var op = el('div', 'hk-opening', '<div class="hk-opening-card"><span class="hk-opening-day">第 <b class="num">' + save.day + '</b> 天</span><span class="display hk-opening-h">开门营业</span>' + (ev ? '<span class="hk-opening-ev">' + esc(ev.icon) + ' ' + esc(ev.name) + '</span>' : '') + '</div>');
    V.hall.appendChild(op);
    setTimeout(function () { op.remove(); }, 1700);
  }

  function partyKey(p, i) {
    if (!p) return 'empty' + (run.dirty[i] ? (run.cleaning[i] ? '-cleaning' : '-dirty') : '');
    var k = p.id + '|' + p.state + '|' + (p.claimed || '') + '|' + (p.angry ? 'a' : '');
    if (p.ticket) k += '|' + p.ticket.items.map(function (i) { return i.st === 'done' ? 1 : 0; }).join('');
    return k;
  }
  function staffName(uid) { for (var i = 0; i < run.staff.length; i++) if (run.staff[i].uid === uid) return run.staff[i].s.name; return '员工'; }
  function bubbleHtml(p) {
    var claimed = p.claimed ? '<span class="hk-bub-claim">' + esc(staffName(p.claimed)) + '…</span>' : '';
    switch (p.state) {
      case 'order': return ['is-order', (ic('note') || '📝') + '<b>点单</b>' + claimed];
      case 'wait':
        if (ready(p.ticket)) return ['is-ready', (ic('cloche') || '🍽') + '<b>上菜</b>' + claimed];
        var mx = V.bubMax || 5, its = p.ticket.items, shown = its.slice(0, its.length > mx ? mx - 1 : mx).map(function (i) { return '<span class="hk-bub-dish' + (i.st === 'done' ? ' is-done' : '') + '">' + esc(REC[i.rid].icon) + '</span>'; }).join('');
        return ['is-wait', shown + (its.length > mx ? '<span class="hk-bub-more">+' + (its.length - mx + 1) + '</span>' : '')];
      case 'eat': return ['is-eat', (ic('eat') || '😋') + '<span class="hk-bub-tx">用餐中</span><i class="hk-bub-prog"><b></b></i>'];
      case 'pay': return ['is-pay', (ic('coin') || '💰') + '<b>收钱</b>' + claimed];
      case 'leave': return p.angry ? ['is-angry', (ic('angry') || '😡') + '<b>走人！</b>'] : ['is-bye', (ic('heart') || '👋') + '<b>多谢！</b>'];
    }
    return ['', ''];
  }
  function partyMood(p) {
    if (p.angry) return 'angry';
    switch (p.state) {
      case 'eat': return 'eating';
      case 'pay': case 'leave': return 'happy';
      default: return p.pLeft / p.pMax < 0.3 ? 'angry' : 'wait';
    }
  }
  function ringCls(f) { return f > 0.5 ? 'p-ok' : f > 0.25 ? 'p-warn' : 'p-bad'; }
  var RING_FACE = { 'p-ok': 'smile', 'p-warn': 'meh', 'p-bad': 'angry' };
  function cashText(m) { return Math.abs(m) >= 100000 ? (m < 0 ? '-¥' : '¥') + (Math.abs(m) / 10000).toFixed(Math.abs(m) >= 1e6 ? 0 : 1) + '万' : money(m); }
  // 卡座的一次性小动画：放在卡座里单独一层上，重画卡座时不会被打断
  function tfx(te, name) {
    var f = te._tfx; if (!f) return;
    f.className = 'hk-tfx'; void f.offsetWidth; f.className = 'hk-tfx is-' + name;
  }
  function ringBell() {
    var b = V.bell; if (!b) return;
    b.classList.remove('is-ring'); void b.offsetWidth; b.classList.add('is-ring');
  }
  // 卡座从一个状态变到另一个状态时的反馈。只看画面上的前后状态，不碰规则。
  function tableFx(te, p, prev, now) {
    if (!prev || run.ending) return;
    if (prev === 'order' && now === 'wait') { if (p && p.ticket) V.notes.push([te, p.ticket.id]); }
    else if (now === 'eat') tfx(te, 'served');
    else if (now === 'pay') tfx(te, 'bill');
    else if (now === 'leave') tfx(te, 'paid');
    else if (now === 'angry') { tfx(te, 'angry'); edgePulse(); }
    else if (prev === 'cleaning' && now === 'empty') {
      var r = te.getBoundingClientRect();
      burst(r.left + r.width / 2, r.bottom - r.height * 0.24, { n: 7, cls: 'is-star', html: ic('sparkle', 16), dist: Math.max(34, r.width * 0.42), dur: 650 });
    }
  }

  function updateBiz() {
    if (!run || !V.root) return;
    var L = V.last;
    // HUD：太阳沿着时间条走，走到头就打烊
    var remain = Math.max(0, run.len - run.t);
    var tp = Math.round(clamp(run.t / run.len, 0, 1) * 1000);
    if (L.tp !== tp) {
      L.tp = tp;
      V.timerFill.style.transform = 'scaleX(' + (tp / 1000) + ')';
      V.timerRun.style.transform = 'translateX(' + (tp / 10) + '%)';
      var tod = tp < 700 ? 'day' : tp < 880 ? 'dusk' : 'night';
      if (L.tod !== tod) { L.tod = tod; V.biz.setAttribute('data-time', tod); }
      var mins = Math.floor((7 * 60 + tp / 1000 * 15 * 60) / 5) * 5; // 挂钟：早上 7 点开门，晚上 10 点打烊
      if (L.mins !== mins && V.clock) { L.mins = mins; V.clock.style.setProperty('--h', (mins / 2).toFixed(1) + 'deg'); V.clock.style.setProperty('--m', (mins * 6) + 'deg'); }
    }
    var tt = run.closing ? '打烊中 · 剩' + closingLeft(run) + '单' : fmtT(remain);
    if (L.tt !== tt) { L.tt = tt; V.timerTxt.textContent = tt; V.timer.classList.toggle('is-late', remain <= 15); V.timer.classList.toggle('is-closing', !!run.closing); }
    // 现金：数字滚到新的数
    var m = Math.round(save.money);
    if (L.money !== m) { L.mFrom = (L.mShown == null || rm()) ? m : L.mShown; L.money = m; L.mT0 = performance.now(); V.cash.classList.toggle('is-neg', m < 0); }
    if (L.mShown !== m) {
      var mk = clamp((performance.now() - L.mT0) / 480, 0, 1);
      var msh = Math.round(L.mFrom + (m - L.mFrom) * (1 - Math.pow(1 - mk, 3)));
      if (msh !== L.mShown) { L.mShown = msh; V.cashN.textContent = cashText(msh); }
    }
    if (L.rep !== save.rep) {
      L.rep = save.rep; var s = stars();
      if (L.stars !== s) { if (L.stars != null && s > L.stars) { V.stars.classList.remove('is-up'); void V.stars.offsetWidth; V.stars.classList.add('is-up'); } L.stars = s; V.stars.innerHTML = starsInner(s); }
      V.repBar.style.width = pct(repProgress(save.rep));
    }
    var gs = (save.today ? save.today.goals : []).map(function (g) { return goalShort(g, run.td); });
    var gk = gs.map(function (x) { return x.cls + ':' + x.txt; }).join('#');
    if (L.gk !== gk) {
      var was = L.gcls || [], fresh = false;
      V.goalbar.innerHTML = gs.map(function (x, gi2) {
        var just = L.gk != null && x.cls === 'is-done' && was[gi2] !== 'is-done';
        if (just) fresh = true;
        return '<span class="hk-goalchip ' + x.cls + (just ? ' is-just' : '') + '" style="--gp:' + x.p.toFixed(3) + '">' + x.ic + '<span>' + esc(x.txt) + '</span></span>';
      }).join('');
      if (fresh) sfx('good');
      L.gk = gk; L.gcls = gs.map(function (x) { return x.cls; });
    }
    // 门口排队
    var qk = run.queue.map(function (p) { return p.id; }).join(',');
    if (L.qk !== qk) {
      L.qk = qk;
      V.queue.innerHTML = run.queue.length ? run.queue.map(function (p) {
        return '<span class="hk-qp" data-pid="' + p.id + '"><span class="hk-qp-ic">' + p.icons.map(function (ic2, k) { return person(p.seeds ? p.seeds[k] : k, p.cust.id, 'wait', 26) || esc(ic2); }).join('') + '</span><i class="hk-qp-bar"><b></b></i></span>';
      }).join('') : '<span class="hk-queue-empty">门口</span>';
    }
    if (run.queue.length) {
      var bars = V.queue.querySelectorAll('.hk-qp-bar b');
      run.queue.forEach(function (p, i) { if (bars[i]) { var f = clamp(p.pLeft / p.pMax, 0, 1); bars[i].style.width = pct(f); bars[i].className = ringCls(f); } });
    }
    // 有新客人进门：门铃摇一下
    var topId = 0;
    for (var pi = 0; pi < run.parties.length; pi++) if (run.parties[pi].id > topId) topId = run.parties[pi].id;
    if (L.topId != null && topId > L.topId) ringBell();
    if (L.topId == null || topId > L.topId) L.topId = topId;
    // 卡座
    for (var i = 0; i < V.tableEls.length; i++) {
      var te = V.tableEls[i], p = run.tables[i];
      var k = partyKey(p, i);
      if (te._k !== k) {
        te._k = k;
        var cls = 'hk-table', now, doneN = 0;
        if (!p) {
          te._guests.innerHTML = ''; te._gid = null;
          if (run.dirty[i]) {
            now = run.cleaning[i] ? 'cleaning' : 'dirty';
            cls += ' is-empty ' + (run.cleaning[i] ? 'is-cleaning' : 'is-dirty');
            te._desk.innerHTML = run.cleaning[i] ? '<span class="hk-desk-free">擦紧…</span>' : '<span class="hk-dirty-mark">' + (ic('sponge') || '🧽') + '擦桌</span>';
          } else { now = 'empty'; cls += ' is-empty'; te._desk.innerHTML = '<span class="hk-desk-free">空台</span>'; }
          te._bubble.hidden = true; te._ring.hidden = true; te._vip.hidden = true;
        } else {
          now = p.angry ? 'angry' : p.state;
          if (te._gid !== p.id) {
            te._gid = p.id; te._gmood = null;
            te._guests.innerHTML = p.icons.map(function (ic2) { return '<span class="hk-guest">' + esc(ic2) + '</span>'; }).join('');
          }
          if (p.state === 'eat' || p.state === 'pay' || (p.state === 'leave' && p.dishes)) {
            te._desk.innerHTML = (p.dishes || []).slice(0, 6).map(function (rid) { return '<span class="hk-desk-dish">' + esc(REC[rid].icon) + '</span>'; }).join('');
          } else {
            te._desk.innerHTML = '<span class="hk-desk-name">' + (p.tag ? '<b>' + esc(p.tag) + '</b>' + (p.tag !== p.cust.name ? ' ' + esc(p.cust.name) : '') : esc(p.cust.name)) + '</span>';
          }
          if (p.ticket) p.ticket.items.forEach(function (it) { if (it.st === 'done') doneN++; });
          var b = bubbleHtml(p);
          // 气泡弹一下：状态变了，或者又有一道菜做好了
          var pop = te._st !== now || te._bcls !== b[0] || doneN > (te._doneN || 0);
          te._bcls = b[0];
          te._bubble.className = 'hk-bubble ' + b[0]; te._bubble.innerHTML = '<span class="hk-bub-in' + (pop ? ' is-pop' : '') + '">' + b[1] + '</span>'; te._bubble.hidden = false;
          te._ring.hidden = !(p.state === 'order' || p.state === 'wait' || p.state === 'pay');
          te._vip.hidden = !p.tag;
          cls += ' st-' + p.state + (p.angry ? ' is-angry' : '') + (p.tag ? ' is-vip' : '');
          if (p.state === 'wait' && ready(p.ticket)) cls += ' is-ready';
          te._eatBar = te._bubble.querySelector('.hk-bub-prog b');
        }
        te._doneN = doneN;
        te.className = cls;
        if (te._st !== now) { var prev = te._st; te._st = now; tableFx(te, p, prev, now); }
      }
      if (p && !te._ring.hidden) {
        var f = clamp(p.pLeft / p.pMax, 0, 1);
        te._ring.style.setProperty('--p', f.toFixed(3));
        var rc = ringCls(f);
        if (te._rc !== rc) { te._rc = rc; te._ring.className = 'hk-ring ' + rc; te._face.innerHTML = ic(RING_FACE[rc]); }
      }
      if (p && p.state === 'eat' && te._eatBar) te._eatBar.style.width = pct(clamp(p.eatT / p.eatDur, 0, 1));
      if (p && window.Art) {
        var md = partyMood(p);
        if (te._gmood !== md) {
          te._gmood = md;
          var gs2 = te._guests.children;
          for (var gi = 0; gi < gs2.length; gi++) gs2[gi].innerHTML = person(p.seeds ? p.seeds[gi] : gi, p.cust.id, md, 40) || esc(p.icons[gi]);
        }
      }
    }
    // 出菜单
    syncSlips(V.rail, V.slips, run.tickets);
    var cnt = run.tickets.length;
    if (L.cnt !== cnt) { L.cnt = cnt; V.railCount.textContent = cnt; V.railEmpty.hidden = cnt > 0; V.biz.classList.toggle('is-rail-empty', cnt === 0); }
    if (V.phone) syncSlips(V.phone.list, V.phone.slips, run.tickets.filter(function (t) { return t.kind === 'delivery'; }), true);
    // 刚点的单：小单子飞到出菜单；是玩家自己点的，就把那张纸条滚到看得见的地方
    if (V.notes.length) {
      V.notes.forEach(function (nt) {
        var sl = V.slips.get(nt[1]);
        if (sl && ui.showTicket === nt[1]) { try { sl.scrollIntoView({ behavior: rm() ? 'auto' : 'smooth', block: 'nearest', inline: 'nearest' }); } catch (e) { } }
        var rr = V.rail.getBoundingClientRect(), sr = sl ? sl.getBoundingClientRect() : rr;
        flyNote(nt[0], { left: clamp(sr.left, rr.left, rr.right - 60), top: clamp(sr.top, rr.top, rr.bottom - 30), width: Math.min(sr.width, 60), height: 30 });
      });
      V.notes.length = 0; ui.showTicket = null;
    }
    // 员工
    V.staffEls.forEach(function (c) {
      var w = c._w, tk = w.task, key = tk ? tk.kind + (tk.p ? tk.p.id : '') + (tk.item ? tk.item.uid : '') + (tk.ticket ? tk.ticket.id : '') : 'idle';
      if (c._k !== key) {
        c._k = key;
        c._tx.textContent = staffTaskText(w);
        var sl = !!(tk && tk.kind === 'slack');
        c.classList.toggle('is-busy', !!tk && !sl);
        if (c._sl !== sl) {
          c._sl = sl; c.classList.toggle('is-slacking', sl);
          var icn = c.querySelector('.hk-sc-ic'); var tp2 = stType(w.s);
          if (window.Art) icn.innerHTML = person(w.uid * 7919, tp2.role, sl ? 'sleepy' : 'neutral', 34);
        }
      }
      c._bar.style.width = tk ? pct(clamp(tk.t / tk.dur, 0, 1)) : '0%';
    });
    // 外卖手机
    if (save.delivery) {
      var dn = 0; run.tickets.forEach(function (t) { if (t.kind === 'delivery') dn++; });
      if (L.dn !== dn) { L.dn = dn; V.fabBadge.textContent = dn; V.fabBadge.hidden = dn === 0; V.fab.classList.toggle('is-has', dn > 0); }
    }
  }
  function staffTaskText(w) {
    var tk = w.task, role = stType(w.s).role;
    if (!tk) return role === 'chef' || role === 'barista' ? '等单中' : '待命';
    switch (tk.kind) {
      case 'order': return (tk.p.table + 1) + '号台点单';
      case 'serve': return (tk.p.table + 1) + '号台上菜';
      case 'collect': return (tk.p.table + 1) + '号台收钱';
      case 'cook': return '做' + REC[tk.item.rid].name;
      case 'pack': return '打包外卖';
      case 'clean': return '擦' + (tk.table + 1) + '号台';
      case 'slack': return (tk.msg || '摸鱼中') + ' · 点我！';
    }
    return '忙紧';
  }

  // ---- 纸条 ----
  function createSlip(t) {
    var s = el('div', 'hk-slip' + (t.kind === 'delivery' ? ' is-del' : ''));
    s.dataset.tid = t.id;
    var head = t.kind === 'delivery'
      ? '<span class="hk-slip-where">' + esc((PLAT[t.plat] || { icon: '🛵' }).icon) + ' ' + esc((PLAT[t.plat] || { name: '外卖' }).name) + '</span><span class="num">No.' + pad3(t.no) + '</span>'
      : '<span class="num">No.' + pad3(t.no) + '</span><span class="hk-slip-where">' + (t.table + 1) + '号台</span>';
    s.innerHTML = '<i class="hk-slip-clip"></i><div class="hk-slip-head">' + head + '</div>' +
      (t.kind === 'delivery' ? '<div class="hk-slip-timer"><i></i><span class="num"></span></div>' : '') +
      '<div class="hk-slip-items"></div><div class="hk-slip-foot" hidden></div>';
    var box = s.querySelector('.hk-slip-items');
    s._items = new Map();
    t.items.forEach(function (it) {
      var r = REC[it.rid];
      var b = el('button', 'hk-item st-todo');
      b.type = 'button';
      b.dataset.act = 'cook'; b.dataset.tid = t.id; b.dataset.uid = it.uid;
      b.innerHTML = '<span class="hk-item-ic">' + esc(r.icon) + '</span><span class="hk-item-nm">' + esc(r.name) + '</span><span class="hk-item-st"></span><i class="hk-item-prog"><b></b></i>';
      b._st = b.querySelector('.hk-item-st'); b._bar = b.querySelector('.hk-item-prog b'); b._k = null;
      box.appendChild(b); s._items.set(it.uid, b);
    });
    s._foot = s.querySelector('.hk-slip-foot');
    s._timerBar = s.querySelector('.hk-slip-timer i');
    s._timerTx = s.querySelector('.hk-slip-timer span');
    s._fk = null;
    return s;
  }
  function itemStatus(it) {
    switch (it.st) {
      case 'todo': return '<span class="hk-do">' + (ic('chef') || '✋') + '亲手做</span>';
      case 'player': return '<span class="hk-doing">你在做…</span>';
      case 'staff': return '<span class="hk-staffdo">' + esc(staffName(it.by)) + ' 做紧</span>';
      case 'done': return '<span class="hk-stamp g-' + it.grade + '">' + it.grade + '</span>';
    }
    return '';
  }
  function updateSlip(s, t) {
    t.items.forEach(function (it) {
      var b = s._items.get(it.uid); if (!b) return;
      var k = it.st + (it.by || '') + (it.grade || '');
      if (b._k !== k) { b._k = k; b.className = 'hk-item st-' + it.st; b._st.innerHTML = itemStatus(it); b.disabled = it.st !== 'todo'; }
      if (it.st === 'staff') b._bar.style.width = pct(clamp(it.prog / it.dur, 0, 1));
    });
    var rd = ready(t), fk;
    if (t.kind === 'dine') {
      fk = rd ? (t.party && t.party.claimed ? 'w' : 'r') : '';
    } else {
      fk = !rd ? '' : t.packed ? 'send' : t.packing ? 'packing' + t.packing : 'pack';
      var f = clamp(t.tLeft / t.tMax, 0, 1);
      s._timerBar.style.width = pct(f); s._timerBar.className = ringCls(f);
      var sec = Math.ceil(t.tLeft) + 's';
      if (s._tsec !== sec) { s._tsec = sec; s._timerTx.textContent = sec; }
    }
    if (s._fk !== fk) {
      s._fk = fk;
      var fh = '';
      if (fk === 'r') fh = '<button class="btn btn-sm btn-primary hk-slip-btn" data-act="serve" data-tid="' + t.id + '">' + (ic('cloche') || '🍽') + '上菜</button>';
      else if (fk === 'w') fh = '<span class="hk-slip-wait">服务员上菜中…</span>';
      else if (fk === 'pack') fh = '<button class="btn btn-sm btn-yolk hk-slip-btn" data-act="pack" data-tid="' + t.id + '">' + (ic('box') || '📦') + '打包</button>';
      else if (fk === 'send') fh = '<button class="btn btn-sm btn-primary hk-slip-btn" data-act="send" data-tid="' + t.id + '">' + (ic('scooter') || '🛵') + '派送</button>';
      else if (fk.indexOf('packing') === 0) fh = '<span class="hk-slip-wait">' + (t.packing === 'player' ? '你在打包…' : esc(staffName(t.packing)) + ' 打包中…') + '</span>';
      s._foot.innerHTML = fh; s._foot.hidden = !fh;
      s.classList.toggle('is-ready', fk === 'r' || fk === 'pack' || fk === 'send');
    }
  }
  function syncSlips(container, map, list, prepend) {
    var alive = {};
    list.forEach(function (t) {
      alive[t.id] = 1;
      var s = map.get(t.id);
      if (!s) { s = createSlip(t); map.set(t.id, s); container.appendChild(s); }
      updateSlip(s, t);
    });
    map.forEach(function (s, id) {
      if (!alive[id]) { map.delete(id); s.classList.add('is-out'); s.disabled = true; setTimeout(function () { s.remove(); }, 260); }
    });
  }

  // ---- 外卖手机弹层 ----
  function openPhone() {
    if (!run || !save.delivery) return;
    closePhone();
    var ov = el('div', 'overlay hk-phone-ov');
    ov.dataset.act = 'phone-close';
    ov.innerHTML = '<div class="sheet hk-phone" data-stop="1"><div class="hk-phone-head"><span class="display">' + (ic('phone') || '📱') + '外卖平台</span><span class="chip">抽成 ' + pct(num(DELIV.platformFee, 0)) + '</span><button class="btn btn-sm" data-act="phone-close">收起</button></div>' +
      '<div class="hk-phone-list"><div class="hk-phone-empty">' + ic('scooter', 40) + '<span>暂时没有外卖单，手机响了再看～</span></div></div></div>';
    V.root.appendChild(ov);
    V.phone = { ov: ov, list: ov.querySelector('.hk-phone-list'), slips: new Map() };
    updateBiz();
  }
  function closePhone() { if (V.phone) { V.phone.ov.remove(); V.phone = null; } }

  // ---- 暂停 ----
  function pauseGame() {
    if (phase !== 'biz' || !run || paused) return;
    paused = true;
    mgPause(true);
    var ov = el('div', 'overlay hk-center hk-pause-ov');
    var gl = (save.today ? save.today.goals : []).map(function (g) { var st = goalState(g, run.td, false); return '<div class="hk-goal-row ' + (st.done ? 'is-done' : '') + '"><span class="hk-goal-ic">' + (st.done ? '<span class="hk-tick">' + ic('check') + '</span>' : goalIc(g.type)) + '</span><span class="hk-goal-tx">' + esc(g.text) + '</span></div>'; }).join('');
    ov.innerHTML = '<div class="card hk-modal hk-pause" role="dialog" aria-label="暂停"><div class="display hk-modal-h">' + ic('pause') + '暂停中</div>' + (gl ? '<div class="hk-pause-goals">' + gl + '</div>' : '') +
      '<div class="hk-modal-btns"><button class="btn btn-primary btn-block hk-big" data-act="resume">' + ic('play') + '继续营业</button><div class="hk-two"><button class="btn btn-block" data-fb="menu">' + ic('mail') + '反馈</button><button class="btn btn-block" data-act="totitle">回到标题</button></div></div><p class="hk-muted hk-small">回到标题会放弃今天的营业进度（存档停在今天早上）。</p></div>';
    V.root.appendChild(ov); V.pause = ov;
  }
  function resumeGame() {
    if (!paused) return;
    paused = false; lastTs = 0;
    mgPause(false);
    if (V.pause) { V.pause.remove(); V.pause = null; }
  }
  function mgPause(on) { try { if (MG() && MG().pause) { if (on) MG().pause(); else MG().resume(); } } catch (e) { } }
  document.addEventListener('visibilitychange', function () { if (document.hidden) pauseGame(); });

  // ---- 循环 ----
  function loop(ts) {
    rafId = requestAnimationFrame(loop);
    var dt = lastTs ? Math.min(0.1, Math.max(0, (ts - lastTs) / 1000)) : 0;
    lastTs = ts;
    if (phase !== 'biz' || !run) return;
    if (!paused) {
      var rem = dt * speed;
      while (rem > 1e-6 && run && phase === 'biz') { var s = Math.min(rem, 0.25); sim(s); rem -= s; }
    }
    if (run && phase === 'biz') updateBiz();
  }
  function startLoop() { stopLoop(); lastTs = 0; rafId = requestAnimationFrame(loop); }
  function stopLoop() { if (rafId) cancelAnimationFrame(rafId); rafId = 0; }

  // ================================================================
  // 打烊结算
  // ================================================================
  function renderSettle() {
    scene('settle');
    var S = ui.settle, td = S.td;
    var net = td.income - S.wages - S.rent - S.cost;
    var li = 0; // 小票一行一行打出来：每一行排一个号
    var line = function (label, val, cls, extra) { return '<div class="hk-rc-line ' + (cls || '') + '" style="--i:' + (++li) + '"><span>' + label + (extra ? ' <small>' + extra + '</small>' : '') + '</span><span class="num">' + val + '</span></div>'; };
    var sec = function (t) { return '<div class="hk-rc-sec" style="--i:' + (++li) + '">' + t + '</div>'; };
    var h = '<div class="hk-page hk-settle">' +
      (S.won ? '<section class="card hk-win"><div class="hk-win-ic">🏯🎉</div><div class="display hk-win-h">全国连锁达成！</div><p>从巷口路边摊，到北京王府井五星旗舰店——' + (save.branches.length + 1) + ' 家巷口茶餐厅遍布全国。</p><p class="hk-muted hk-small">游戏会继续，钱还能越赚越多。</p></section>' : '') +
      '<div class="hk-printer" aria-hidden="true"><i></i></div>' +
      '<div class="hk-receipt is-printing" data-act="settle-skip"><div class="hk-rc-head" style="--i:0"><div class="display hk-rc-shop">' + esc(shopName()) + '</div><div class="hk-rc-sub">打烊结算 · 第 <span class="num">' + S.day + '</span> 天' + (S.forced ? ' · 提前收工' : '') + '</div></div>' +
      sec('收入') +
      line('堂食收入', signed(td.dineIncome, '¥'), 'is-plus', '服务 ' + td.served + ' 位') +
      line('小费', signed(td.tips, '¥'), 'is-plus');
    if (save.delivery || td.delIncome) {
      h += line('外卖收入', signed(td.delIncome, '¥'), 'is-plus', td.deliveries + ' 单') + line('平台抽成', signed(-td.delFee, '¥'), 'is-minus');
    }
    h += sec('支出') +
      line('员工工资', signed(-S.wages, '¥'), 'is-minus', save.staff.length + ' 人') +
      line('房租', signed(-S.rent, '¥'), 'is-minus') +
      line('食材成本', signed(-S.cost, '¥'), 'is-minus', td.dishes + ' 份') +
      '<div class="hk-rc-total hk-rc-net" style="--i:' + (li + 1) + '">' + line('今日净利', signed(net, '¥'), net >= 0 ? 'is-plus' : 'is-minus') + '</div>';
    if (S.branchInc) h += line('分店分红', signed(S.branchInc, '¥'), 'is-plus', S.branchRows.length + ' 家分店');
    if (S.goalReward) h += line('目标奖励', signed(S.goalReward, '¥'), 'is-plus');
    var achR = 0; S.achs.forEach(function (a) { achR += num(a.reward, 0); });
    if (achR) h += line('成就奖励', signed(achR, '¥'), 'is-plus');
    h += '<div class="hk-rc-total big hk-rc-cash" style="--i:' + (li + 1) + '">' + line('现金结余', money(save.money), save.money < 0 ? 'is-minus' : '') + '</div>';
    var starUp = S.starsAfter > S.starsBefore, starDown = S.starsAfter < S.starsBefore;
    h += '<div class="hk-rc-rep" style="--i:' + (++li) + '"><span>口碑</span><span class="num ' + (S.repDelta >= 0 ? 'is-plus' : 'is-minus') + '">' + signed(S.repDelta) + '</span>' + starsHtml(S.starsAfter, starUp ? 'is-up' : '') +
      (starUp ? '<span class="chip hk-chip-yolk">升星！' + esc(titleOf(S.starsAfter)) + '</span>' : starDown ? '<span class="chip hk-chip-bad">掉星</span>' : '') + '</div>';
    if (td.angry) h += '<div class="hk-rc-note" style="--i:' + (++li) + '">' + ic('angry') + td.angry + ' 位客人生气离开' + (td.late ? ' · ' + td.late + ' 单外卖超时' : '') + '</div>';
    else if (td.late) h += '<div class="hk-rc-note" style="--i:' + (++li) + '">' + ic('scooter') + td.late + ' 单外卖超时</div>';
    h += '<div class="hk-rc-seal display ' + (net >= 0 ? 'is-win' : 'is-loss') + '" style="--i:' + (++li) + '" aria-hidden="true"><b>' + (net >= 0 ? '盈' : '亏') + '</b></div>';
    h += '<div class="hk-rc-tear"></div></div>';
    if (S.goals.length) {
      h += '<section class="card hk-sec hk-goals"><div class="hk-sec-h display">' + ic('target') + '今日目标</div>';
      S.goals.forEach(function (x) {
        h += '<div class="hk-goal-row ' + (x.done ? 'is-done' : 'is-fail') + '"><span class="hk-goal-ic"><span class="hk-tick' + (x.done ? '' : ' is-no') + '">' + (ic(x.done ? 'check' : 'cross') || (x.done ? '✅' : '❌')) + '</span></span><span class="hk-goal-tx">' + esc(x.g.text) + '</span><span class="' + (x.done ? 'hk-goal-rw' : 'chip') + ' num">' + (x.done ? '+' + money(x.g.reward) : '未达成') + '</span></div>';
      });
      h += '</section>';
    }
    if (S.achs.length) {
      h += '<section class="card hk-sec hk-sec-gold"><div class="hk-sec-h display">' + ic('trophy') + '新成就</div>';
      S.achs.forEach(function (a) { h += '<div class="hk-goal-row is-done"><span class="hk-goal-ic">' + esc(a.icon) + '</span><span class="hk-goal-tx"><b>' + esc(a.name) + '</b> · ' + esc(a.desc) + '</span><span class="hk-goal-rw num">+' + money(a.reward || 0) + '</span></div>'; });
      h += '</section>';
    }
    if (S.ups.length) {
      h += '<section class="card hk-sec"><div class="hk-sec-h display">' + ic('up') + '熟练度提升</div>';
      S.ups.forEach(function (u) { h += '<div class="hk-goal-row"><span class="hk-goal-ic">' + esc(u.r.icon) + '</span><span class="hk-goal-tx">' + esc(u.r.name) + ' 升到 Lv' + u.lv + '</span><span class="chip num">售价 +' + (u.lv * 8) + '%</span></div>'; });
      h += '</section>';
    }
    h += '<p class="hk-muted hk-center-t">已自动存档</p></div>' +
      '<footer class="hk-foot"><div class="hk-foot-in"><button class="btn btn-primary btn-block hk-big is-cta" data-act="to-hub">进入经营中心' + ic('next') + '</button></div></footer>';
    setScreen(h, 'is-page');
    if (S.achs.length || starUp) setTimeout(function () { sfx('perfect'); }, 400);
    // 小票一行一行打出来，净利和现金的数字滚出来，最后盖章。点一下小票就直接看结果。
    var rc = app.querySelector('.hk-receipt');
    var netEl = rc.querySelector('.hk-rc-net .num'), cashEl = rc.querySelector('.hk-rc-cash .num');
    var finish = function (quiet) {
      if (rc._done) return;
      rc._done = true; netEl._count = cashEl._count = null;
      netEl.textContent = signed(net, '¥'); cashEl.textContent = money(save.money);
      rc.classList.remove('is-printing'); rc.classList.add('is-done');
      if (!quiet && rc.isConnected) sfx('stamp');
    };
    rc._finish = function () { finish(true); };
    if (rm()) finish(true);
    else {
      var STEP = 80, at = function (sel) { var n = rc.querySelector(sel); return 200 + (n ? +n.style.getPropertyValue('--i') || 0 : 0) * STEP; };
      var cash0 = save.money - Math.round(net) - S.branchInc - S.goalReward - achR;
      netEl.textContent = signed(0, '¥'); cashEl.textContent = money(cash0);
      setTimeout(function () { if (!rc._done && rc.isConnected) countTo(netEl, 0, Math.round(net), function (v) { return signed(v, '¥'); }, 550); }, at('.hk-rc-net'));
      setTimeout(function () { if (!rc._done && rc.isConnected) countTo(cashEl, cash0, save.money, money, 650); }, at('.hk-rc-cash'));
      setTimeout(function () { finish(false); }, at('.hk-rc-seal') + 260);
    }
  }

  // ================================================================
  // 经营中心
  // ================================================================
  var TABS = [['staff', 'people', '员工'], ['research', 'flask', '研发'], ['upgrade', 'up', '升级'], ['menu', 'menu', '菜单'], ['delivery', 'scooter', '外卖'], ['map', 'map', '版图'], ['ach', 'trophy', '成就']];
  function enterHub() {
    phase = 'hub'; stopLoop(); run = null;
    save.phase = 'hub'; persist();
    ui.fireConfirm = null;
    renderHub(false);
  }
  // 页签上的小黄点：这一页现在有买得起的东西。只是提示，用的判断和各页里的按钮一样。
  function tabHint(tab) {
    var st = stars();
    switch (tab) {
      case 'staff':
        return save.staff.some(function (x) { var nx = stType(x).levels[x.level + 1]; return nx && canSpend(nx.upgradeCost || 0); }) ||
          STAFF.some(function (t) { var have = save.staff.filter(function (x) { return x.typeId === t.id; }).length; return have < staffCap(t) && st >= (t.unlockStars || 0) && !(t.role === 'packer' && !save.delivery) && canSpend(t.hireCost || 0); });
      case 'research': return RECIPES.some(function (r) { return recipeStatus(r) === 'available' && canSpend((r.research && r.research.cost) || 0); });
      case 'upgrade':
        return EQUIP.some(function (e) { return !hasEquip(e.id) && st >= (e.stars || 0) && canSpend(e.cost || 0); }) ||
          UPGRADES.some(function (u) { var nx = u.levels[upgLevel(u.id)]; return nx && canSpend(nx.cost || 0); });
      case 'menu': return save.menu.length < upgVal('menuSlots') && save.unlocked.length > save.menu.length;
      case 'delivery':
        if (!save.delivery) return st >= DELIV.unlockStars && canSpend(DELIV.unlockCost);
        return PLATFORMS.some(function (pf) { return save.platforms.indexOf(pf.id) < 0 && st >= (pf.stars || 0) && canSpend(pf.cost || 0); });
      case 'map': { var c = nextCity(); return !!c && !expandBlock(c) && canSpend(expandCost(c)); }
    }
    return false;
  }
  function renderHub(keep) {
    scene('hub');
    var s = stars();
    var h = '<div class="hk-page hk-hub">' +
      '<header class="hk-hubhead"><div class="hk-hh-top"><div class="hk-hh-sign display">' + esc(shopName()) + '</div><button class="btn btn-sm hk-hh-save" data-act="save-open">' + ic('save') + '存档</button></div>' +
      '<div class="hk-hh-row"><span class="chip">' + esc(titleOf(s)) + '</span><span class="hk-hh-day">明天：第 <span class="num">' + save.day + '</span> 天</span></div>' +
      '<div class="hk-hh-stats"><div class="hk-hh-cash ' + (save.money < 0 ? 'is-neg' : '') + '">' + ic('coin') + '<span class="num">' + money(save.money) + '</span></div>' +
      '<div class="hk-hh-rep">' + starsHtml(s) + '<span class="hk-rep-bar"><i style="width:' + pct(repProgress(save.rep)) + '"></i></span><span class="hk-hh-reptx num">' + save.rep + (s < MAXSTARS ? '/' + REPSTARS[s + 1] : '') + ' 口碑</span></div></div>' +
      (save.money < 0 ? '<div class="hk-warnbar">' + ic('warn') + '现金为负：暂时不能雇人、研发或升级。先营业赚钱吧！</div>' : '') +
      '</header><main class="hk-hub-body' + (ui.tabShown !== ui.tab ? ' is-enter' : '') + '" data-tab="' + ui.tab + '">' + tabHtml(ui.tab) + '</main></div>' +
      '<footer class="hk-foot hk-hubfoot"><div class="hk-foot-in"><nav class="hk-tabs" role="tablist">' +
      TABS.map(function (t) { return '<button class="hk-tab' + (ui.tab === t[0] ? ' is-on' : '') + '" role="tab" aria-selected="' + (ui.tab === t[0]) + '" data-act="tab" data-id="' + t[0] + '"><span class="hk-tab-ic">' + ic(t[1]) + (ui.tab !== t[0] && tabHint(t[0]) ? '<i class="hk-tab-dot"></i>' : '') + '</span><span>' + t[2] + '</span></button>'; }).join('') +
      '</nav><button class="btn btn-primary btn-block hk-big hk-start is-cta" data-act="start-day"' + (menuFoods().length ? '' : ' disabled') + '>开始营业' + ic('next') + '</button></div></footer>';
    var before = ui.hubCash, samePage = shownPhase === 'hub';
    ui.tabShown = ui.tab;
    setScreen(h, 'is-page is-hub');
    // 花了钱或者进了账：现金的数字滚到新的数
    ui.hubCash = save.money;
    if (samePage && before != null && before !== save.money) {
      var cn = app.querySelector('.hk-hh-cash .num');
      countTo(cn, before, save.money, money, 500);
      var hc = cn && cn.parentNode; if (hc) hc.classList.add(save.money < before ? 'is-spent' : 'is-gain');
    }
  }
  function tabHtml(tab) {
    switch (tab) {
      case 'staff': return tabStaff();
      case 'research': return tabResearch();
      case 'upgrade': return tabUpgrade();
      case 'menu': return '<section class="card hk-sec"><div class="hk-sec-h display">' + ic('menu') + '上架菜单 <span class="chip num">' + save.menu.length + '/' + upgVal('menuSlots') + '</span></div><p class="hk-muted">点一下上架 / 下架（至少 1 道食物）。出品越多熟练度越高，每级售价 +8%。</p>' + flowHtml() + menuListHtml(false) + '</section>';
      case 'delivery': return tabDelivery();
      case 'ach': return tabAch();
      case 'map': return tabMap();
    }
    return '';
  }
  function btnSpend(act, id, label, cost) {
    var ok = canSpend(cost), why = spendReason(cost);
    return '<button class="btn btn-sm ' + (ok ? 'btn-primary' : '') + '" data-act="' + act + '" data-id="' + esc(id) + '"' + (ok ? '' : ' disabled') + '>' + label + '</button>' + (ok ? '' : '<span class="hk-why">' + why + '</span>');
  }
  function roleEffect(t, L) {
    var sp = num(L.speed, 1);
    switch (t.role) {
      case 'waiter': return '点单/上菜 ' + (2.5 / sp).toFixed(1) + 's · 全场耐心消耗 −' + pct(num(L.bonus, 0));
      case 'chef': return '做 ≤' + num(L.maxTier, 1) + '档食物 · 速度' + mul(sp) + ' · 品质 ' + pct(num(L.quality, 0));
      case 'barista': return '做 ≤' + num(L.maxTier, 1) + '档饮品 · 速度' + mul(sp) + ' · 品质 ' + pct(num(L.quality, 0));
      case 'cashier': return '收钱 ' + (1.5 / sp).toFixed(1) + 's · 小费 +' + pct(num(L.bonus, 0));
      case 'packer': return '打包并派送 ' + (3 / sp).toFixed(1) + 's';
    }
    return '';
  }
  function tabStaff() {
    var h = '<div class="hk-sec-title display">' + ic('people') + '在职员工 <span class="chip num">' + save.staff.length + '</span><span class="hk-sec-sub">日薪合计 <b class="num">' + money(totalWages()) + '</b></span></div>';
    if (!save.staff.length) h += '<div class="card hk-empty">还没有员工。先自己忙几天，攒够钱就请个帮手吧～</div>';
    save.staff.forEach(function (s) {
      var t = stType(s), L = stLevel(s), next = t.levels[s.level + 1];
      h += '<div class="card hk-row"><div class="hk-row-ic">' + (person(s.uid * 7919, t.role, 'happy', 44) || esc(t.icon)) + '</div><div class="hk-row-main">' +
        '<div class="hk-row-title">' + esc(s.name) + ' <span class="chip">' + esc(t.name) + '</span> <span class="chip num">Lv' + (s.level + 1) + '/' + t.levels.length + '</span></div>' +
        '<div class="hk-row-sub">' + roleEffect(t, L) + ' · 日薪 <span class="num">' + money(L.wage || 0) + '</span></div>' +
        (next ? '<div class="hk-row-sub hk-next">升级后：' + roleEffect(t, next) + ' · 日薪 <span class="num">' + money(next.wage || 0) + '</span></div>' : '') +
        '</div><div class="hk-row-act">' +
        (next ? btnSpend('upstaff', s.uid, '升级 ' + money(next.upgradeCost || 0), next.upgradeCost || 0) : '<span class="chip hk-chip-yolk">满级</span>') +
        (ui.fireConfirm === s.uid
          ? '<div class="hk-inline-confirm"><span>确定解雇？</span><button class="btn btn-sm btn-danger" data-act="fire-yes" data-id="' + s.uid + '">解雇</button><button class="btn btn-sm" data-act="fire-no">取消</button></div>'
          : '<button class="btn btn-sm btn-ghost hk-fire" data-act="fire" data-id="' + s.uid + '">解雇</button>') +
        '</div></div>';
    });
    h += '<div class="hk-sec-title display">' + ic('plus') + '招聘</div><p class="hk-muted hk-small">员工名额随卡座数增加：厨师≈卡座×0.75，服务员≈卡座÷2，饮品师≈卡座÷3；打包员随外卖平台数增加。</p>';
    var st = stars();
    STAFF.forEach(function (t) {
      var have = save.staff.filter(function (s) { return s.typeId === t.id; }).length;
      var L0 = t.levels[0] || {};
      var act;
      var cap = staffCap(t);
      if (have >= cap) act = '<span class="chip">已满 ' + have + '/' + cap + '</span>';
      else if (st < (t.unlockStars || 0)) act = '<span class="chip hk-chip-lock">' + LOCK + '需 ' + t.unlockStars + ' 星</span>';
      else if (t.role === 'packer' && !save.delivery) act = '<span class="chip hk-chip-lock">' + LOCK + '先开通外卖</span>';
      else act = btnSpend('hire', t.id, '雇佣 ' + money(t.hireCost || 0), t.hireCost || 0);
      h += '<div class="card hk-row"><div class="hk-row-ic">' + (person(11, t.role, 'neutral', 44) || esc(t.icon)) + '</div><div class="hk-row-main">' +
        '<div class="hk-row-title">' + esc(t.name) + ' <span class="chip num">' + have + '/' + cap + '</span></div>' +
        '<div class="hk-row-sub">' + esc(t.desc || '') + '</div>' +
        '<div class="hk-row-sub">' + roleEffect(t, L0) + ' · 日薪 <span class="num">' + money(L0.wage || 0) + '</span></div>' +
        '</div><div class="hk-row-act">' + act + '</div></div>';
    });
    return h;
  }
  function tabResearch() {
    var groups = [], gm = {};
    RECIPES.forEach(function (r) { var c = r.cuisine || '其他'; if (!gm[c]) { gm[c] = []; groups.push(c); } gm[c].push(r); });
    var h = '<div class="hk-sec-title display">' + ic('flask') + '菜品研发 <span class="chip num">' + save.unlocked.length + '/' + RECIPES.length + '</span><span class="hk-sec-sub">当前 ' + stars() + ' 星</span></div>';
    groups.forEach(function (g) {
      var list = gm[g];
      var un = list.filter(function (r) { return save.unlocked.indexOf(r.id) >= 0; }).length;
      h += '<div class="hk-cuisine"><div class="hk-cuisine-h display">' + esc(g) + ' <span class="chip num">' + un + '/' + list.length + '</span></div><div class="hk-rcards">';
      list.forEach(function (r) { h += researchCard(r); });
      h += '</div></div>';
    });
    return h;
  }
  function researchCard(r) {
    var st = recipeStatus(r), res = r.research || { cost: 0, stars: 0 };
    var open = !!ui.expanded[r.id];
    var right = '';
    if (st === 'unlocked') {
      var on = save.menu.indexOf(r.id) >= 0;
      right = '<span class="chip hk-chip-ok">已解锁</span>' + (on ? '<span class="hk-onmenu">已上架</span>' : '');
    } else if (st === 'available') right = btnSpend('research', r.id, '研发 ' + money(res.cost || 0), res.cost || 0);
    else if (st === 'stars') right = '<span class="chip hk-chip-lock">' + LOCK + '还差 ' + ((res.stars || 0) - stars()) + ' 星</span>';
    else if (st === 'region') right = '<span class="chip hk-chip-lock">' + (ic('pin') || '🗺️ ') + '在' + esc((CITY[r.region] || {}).short || r.region) + '开店后研发</span>';
    else if (st === 'equip') { var eq = EQ[r.equip]; right = '<span class="chip hk-chip-lock">' + LOCK + '缺' + esc(eq ? eq.icon + eq.name : r.equip) + '</span>'; }
    var h = '<div class="card hk-rcard st-' + st + (open ? ' is-open' : '') + '">' +
      '<button class="hk-rcard-top" data-act="expand" data-id="' + esc(r.id) + '" aria-expanded="' + open + '"><span class="hk-rc-ic">' + esc(r.icon) + '</span>' +
      '<span class="hk-rc-main"><span class="hk-rc-nm">' + esc(r.name) + '</span><span class="hk-rc-meta"><span class="chip">T' + (r.tier || 1) + '</span><span class="chip">' + (isDrink(r) ? '饮品' : '食物') + '</span><span class="num">' + money(Math.round(r.price * num(cityOf().priceMul, 1))) + '</span></span></span><span class="hk-rc-arrow">' + (ic('back') || (open ? '▴' : '▾')) + '</span></button>' +
      '<div class="hk-rcard-act">' + right + '</div>';
    if (open) {
      h += '<div class="hk-rcard-detail"><p class="hk-rc-desc">' + esc(r.desc || '') + '</p><ol class="hk-steps">' +
        (r.steps || []).map(function (s) { return '<li><b>' + esc(s.label || s.type) + '</b><span>' + esc(describe(s)) + '</span></li>'; }).join('') + '</ol>' +
        '<div class="hk-chips"><span class="chip num">售价 ' + money(Math.round(r.price * num(cityOf().priceMul, 1))) + (num(cityOf().priceMul, 1) !== 1 ? '（本城 ' + mul(num(cityOf().priceMul, 1)) + '）' : '') + '</span><span class="chip num">成本 ' + money(r.cost || 0) + '</span><span class="chip num">员工 ' + (r.chefTime || 8) + 's</span><span class="chip">难度 T' + (r.tier || 1) + '</span>' +
        (r.equip && EQ[r.equip] ? '<span class="chip ' + (hasEquip(r.equip) ? 'hk-chip-ok' : 'hk-chip-lock') + '">' + esc(EQ[r.equip].icon + EQ[r.equip].name) + '</span>' : '') +
        (r.research ? '<span class="chip">需 ' + (res.stars || 0) + ' 星</span>' : '<span class="chip">初始菜</span>') + '</div></div>';
    }
    return h + '</div>';
  }
  function fmtEffect(effect, v) {
    switch (effect) {
      case 'tables': return v + ' 张卡座';
      case 'menuSlots': return v + ' 个菜单位';
      case 'patience': return '耐心 ' + mul(v);
      case 'spawn': return '客流 ' + mul(v);
      case 'ease': return '难度放宽 ' + pct(v);
      case 'chefSpeed': return '出品速度 ' + mul(v);
      case 'repGain': return '口碑 ' + mul(v);
      case 'deliveryRate': return '外卖单量 ' + mul(v);
      case 'deliveryTime': return '外卖时限 ' + mul(v);
      case 'deliverySize': return v ? '每单最多 +' + v + ' 份' : '无';
    }
    return String(v);
  }
  function upgBase(effect) { return { tables: C.startTables || 2, menuSlots: C.startMenuSlots || 4, patience: 1, spawn: 1, ease: 0, chefSpeed: 1, repGain: 1, deliveryRate: 1, deliveryTime: 1, deliverySize: 0 }[effect]; }
  function tabUpgrade() {
    var st = stars();
    var h = '<div class="hk-sec-title display">' + ic('flame') + '厨房设备</div>';
    EQUIP.forEach(function (e) {
      var own = hasEquip(e.id);
      var dishes = RECIPES.filter(function (r) { return r.equip === e.id; });
      var act = own ? '<span class="chip hk-chip-ok">已购置</span>' : st < (e.stars || 0) ? '<span class="chip hk-chip-lock">' + LOCK + '需 ' + e.stars + ' 星</span>' : btnSpend('equip', e.id, '购买 ' + money(e.cost || 0), e.cost || 0);
      h += '<div class="card hk-row' + (own ? ' is-owned' : '') + '"><div class="hk-row-ic">' + esc(e.icon) + '</div><div class="hk-row-main"><div class="hk-row-title">' + esc(e.name) + '</div><div class="hk-row-sub">' + esc(e.desc || '') + '</div>' +
        (dishes.length ? '<div class="hk-row-sub hk-dishrow">解锁：' + dishes.map(function (r) { return '<span title="' + esc(r.name) + '">' + esc(r.icon) + '</span>'; }).join('') + '</div>' : '') +
        '</div><div class="hk-row-act">' + act + '</div></div>';
    });
    h += '<div class="hk-sec-title display">' + ic('up') + '店铺升级</div>';
    UPGRADES.forEach(function (u) {
      var lv = upgLevel(u.id), max = u.levels.length, next = u.levels[lv];
      var cur = lv > 0 ? u.levels[lv - 1].value : upgBase(u.effect);
      var dots = ''; for (var i = 0; i < max; i++) dots += '<i class="' + (i < lv ? 'on' : '') + '"></i>';
      h += '<div class="card hk-row"><div class="hk-row-ic">' + esc(u.icon) + '</div><div class="hk-row-main"><div class="hk-row-title">' + esc(u.name) + ' <span class="hk-dots">' + dots + '</span></div>' +
        '<div class="hk-row-sub">' + esc(u.desc || '') + '</div>' +
        '<div class="hk-row-sub">当前：<b>' + fmtEffect(u.effect, cur) + '</b>' + (next ? ' → 下一级：<b>' + fmtEffect(u.effect, next.value) + '</b>' : '') + '</div>' +
        '</div><div class="hk-row-act">' + (next ? btnSpend('upg', u.id, '升级 ' + money(next.cost || 0), next.cost || 0) : '<span class="chip hk-chip-yolk">已满级</span>') + '</div></div>';
    });
    return h;
  }
  function tabDelivery() {
    var st = stars();
    var h = '<div class="hk-sec-title display">' + ic('scooter') + '外卖平台</div>';
    if (!save.delivery) {
      var okStars = st >= DELIV.unlockStars;
      h += '<div class="card hk-sec hk-deliv-lock"><div class="hk-deliv-ic">' + (ic('scooter') || '🛵') + '</div><p>开通外卖后，营业时会接到外卖单。出菜单上的「外卖」按钮会响：做好、打包、派送，超时会扣口碑。</p>' +
        '<div class="hk-goal-row ' + (okStars ? 'is-done' : '') + '"><span class="hk-goal-ic">' + (okStars ? '<span class="hk-tick">' + ic('check') + '</span>' : (ic('star') || '⭐')) + '</span><span class="hk-goal-tx">口碑达到 ' + DELIV.unlockStars + ' 星（当前 ' + st + ' 星）</span></div>' +
        '<div class="hk-goal-row"><span class="hk-goal-ic">' + (ic('coin') || '💰') + '</span><span class="hk-goal-tx">开通费 <b class="num">' + money(DELIV.unlockCost) + '</b> · 平台抽成 ' + pct(DELIV.platformFee) + ' · 外卖售价 ' + mul(DELIV.priceMul) + '</span></div>' +
        '<div class="hk-row-act hk-row-act-wide">' + (okStars ? btnSpend('del-unlock', 'x', '开通外卖 ' + money(DELIV.unlockCost), DELIV.unlockCost) : '<span class="chip hk-chip-lock">' + LOCK + '还差 ' + (DELIV.unlockStars - st) + ' 星</span>') + '</div></div>';
    } else {
      var d = save.dstats;
      h += '<div class="card hk-sec"><div class="hk-statgrid">' +
        '<div><b class="num">' + d.orders + '</b><span>接单</span></div><div><b class="num">' + d.delivered + '</b><span>完成</span></div>' +
        '<div><b class="num">' + d.late + '</b><span>超时</span></div><div><b class="num">' + money(d.income) + '</b><span>净收入</span></div></div>' +
        '<p class="hk-muted">营业时点出菜单上的「外卖」按钮查看订单。平台抽成 ' + pct(DELIV.platformFee) + '，外卖售价 ' + mul(DELIV.priceMul) + '，时限 ' + DELIV.deadline[0] + '~' + DELIV.deadline[1] + ' 秒。雇打包员可自动打包派送。</p></div>';
      h += '<div class="hk-sec-title display">' + ic('phone') + '入驻平台 <span class="chip num">' + save.platforms.length + '/' + PLATFORMS.length + '</span><span class="hk-sec-sub">单量 ' + mul(deliveryRateMul()) + '</span></div>';
      PLATFORMS.forEach(function (pf) {
        var own = save.platforms.indexOf(pf.id) >= 0;
        var act = own ? '<span class="chip hk-chip-ok">已入驻</span>' : st < (pf.stars || 0) ? '<span class="chip hk-chip-lock">' + LOCK + '需 ' + pf.stars + ' 星</span>' : btnSpend('plat', pf.id, '入驻 ' + money(pf.cost || 0), pf.cost || 0);
        h += '<div class="card hk-row' + (own ? ' is-owned' : '') + '"><div class="hk-row-ic">' + esc(pf.icon) + '</div><div class="hk-row-main"><div class="hk-row-title">' + esc(pf.name) + '</div><div class="hk-row-sub">' + esc(pf.desc || '') + '</div><div class="hk-row-sub">订单 +' + mul(num(pf.rate, 1)).slice(1) + ' · 抽成 ' + pct(num(pf.fee, 0.15)) + '</div></div><div class="hk-row-act">' + act + '</div></div>';
      });
      h += '<p class="hk-muted hk-small">外卖单量 = 平台数 × 外卖升级（见「升级」页的满减、保温箱、套餐） × 口碑。外卖不占卡座，是后期的第二条增长线。</p>';
    }
    return h;
  }
  function tabAch() {
    var n = save.achievements.length;
    var h = '<div class="hk-sec-title display">' + ic('trophy') + '成就 <span class="chip num">' + n + '/' + ACHS.length + '</span></div><div class="hk-achs">';
    ACHS.forEach(function (a) {
      var got = save.achievements.indexOf(a.id) >= 0;
      var cur = a.check ? achValue(a.check.type) : 0, tgt = a.check ? num(a.check.value, 1) : 1;
      h += '<div class="card hk-ach' + (got ? ' is-got' : '') + '"><div class="hk-ach-ic">' + esc(a.icon) + '</div><div class="hk-row-main"><div class="hk-row-title">' + esc(a.name) + '</div><div class="hk-row-sub">' + esc(a.desc || '') + '</div>' +
        (got ? '' : '<div class="hk-ach-bar"><i style="width:' + pct(clamp(cur / tgt, 0, 1)) + '"></i></div><div class="hk-row-sub num">' + Math.min(Math.round(cur), tgt) + ' / ' + tgt + '</div>') +
        '</div><div class="hk-ach-r">' + (got ? '<span class="chip hk-chip-yolk">已达成</span>' : '<span class="chip num">+' + money(a.reward || 0) + '</span>') + '</div></div>';
    });
    return h + '</div>';
  }

  // ---- 经营操作 ----
  function afterSpend(msg) { if (msg) toast(msg, 'ok'); checkAchievements(true); persist(); rerender(); }
  function hire(tid) {
    var t = STAFF_BY_ID[tid]; if (!t) return;
    var have = save.staff.filter(function (s) { return s.typeId === tid; }).length;
    if (have >= staffCap(t) || stars() < (t.unlockStars || 0) || (t.role === 'packer' && !save.delivery)) return;
    if (!canSpend(t.hireCost || 0)) { toast(spendReason(t.hireCost || 0)); return; }
    var used = save.staff.map(function (s) { return s.name; });
    var names = (C.staffNames || ['阿明']).filter(function (n) { return used.indexOf(n) < 0; });
    var name = names.length ? pick(names) : pick(C.staffNames || ['阿明']) + (save.staff.length + 1);
    save.money -= t.hireCost || 0;
    save.staff.push({ uid: save.nextUid++, typeId: tid, name: name, level: 0 });
    sfx('coin');
    afterSpend('🎉 ' + name + ' 加入了！（' + t.name + '）');
  }
  function upStaff(uid) {
    var s = save.staff.filter(function (x) { return x.uid === +uid; })[0]; if (!s) return;
    var next = stType(s).levels[s.level + 1]; if (!next) return;
    if (!canSpend(next.upgradeCost || 0)) { toast(spendReason(next.upgradeCost || 0)); return; }
    save.money -= next.upgradeCost || 0; s.level++;
    sfx('perfect');
    afterSpend(s.name + ' 升到 Lv' + (s.level + 1));
  }
  function fire(uid) {
    var i = -1; save.staff.forEach(function (x, j) { if (x.uid === +uid) i = j; });
    if (i < 0) return;
    var s = save.staff.splice(i, 1)[0];
    ui.fireConfirm = null;
    toast(s.name + ' 离开了');
    persist(); rerender();
  }
  function research(rid) {
    var r = REC[rid]; if (!r || recipeStatus(r) !== 'available') return;
    var cost = (r.research && r.research.cost) || 0;
    if (!canSpend(cost)) { toast(spendReason(cost)); return; }
    save.money -= cost;
    save.unlocked.push(rid);
    checkAchievements(true);
    persist(); rerender();
    celebrate(r);
  }
  function celebrate(r) {
    sfx('perfect');
    var root = app.firstChild;
    var ov = el('div', 'overlay hk-center hk-celebrate');
    var conf = '';
    var bits = ['🎉', '✨', '⭐', '🎊', r.icon];
    for (var i = 0; i < 22; i++) conf += '<span class="hk-confetti" style="left:' + rnd(2, 96).toFixed(1) + '%;animation-delay:' + rnd(0, 0.5).toFixed(2) + 's;animation-duration:' + rnd(1.2, 2.2).toFixed(2) + 's">' + esc(pick(bits)) + '</span>';
    var full = save.menu.length >= upgVal('menuSlots');
    var on = save.menu.indexOf(r.id) >= 0;
    ov.innerHTML = conf + '<div class="card hk-modal hk-cele-card"><div class="hk-cele-ic">' + esc(r.icon) + '</div><div class="display hk-modal-h">研发成功！</div><div class="hk-cele-nm display">' + esc(r.name) + '</div><p class="hk-muted">' + esc(r.desc || '') + '</p>' +
      '<div class="hk-modal-btns">' + (on ? '' : '<button class="btn btn-primary btn-block" data-act="cele-list" data-id="' + esc(r.id) + '"' + (full ? ' disabled' : '') + '>📜 一键上架</button>') +
      (full && !on ? '<p class="hk-small hk-muted">菜单位已满，可到「菜单」页换下一道。</p>' : '') +
      '<button class="btn btn-block" data-act="close-ov">好</button></div></div>';
    root.appendChild(ov);
  }
  function buyEquip(id) {
    var e = EQ[id]; if (!e || hasEquip(id) || stars() < (e.stars || 0)) return;
    if (!canSpend(e.cost || 0)) { toast(spendReason(e.cost || 0)); return; }
    save.money -= e.cost || 0; save.equipment.push(id);
    sfx('coin');
    afterSpend(e.icon + ' ' + e.name + ' 已到货！');
  }
  function buyUpg(id) {
    var u = UPGRADES.filter(function (x) { return x.id === id; })[0]; if (!u) return;
    var lv = upgLevel(id), next = u.levels[lv]; if (!next) return;
    if (!canSpend(next.cost || 0)) { toast(spendReason(next.cost || 0)); return; }
    save.money -= next.cost || 0; save.upgrades[id] = lv + 1;
    sfx('coin');
    afterSpend(u.icon + ' ' + u.name + ' 升级：' + fmtEffect(u.effect, next.value));
  }
  function unlockDelivery() {
    if (save.delivery || stars() < DELIV.unlockStars) return;
    if (!canSpend(DELIV.unlockCost)) { toast(spendReason(DELIV.unlockCost)); return; }
    save.money -= DELIV.unlockCost; save.delivery = true;
    if (!save.platforms.length) save.platforms = [PLATFORMS[0].id];
    sfx('perfect');
    afterSpend('🛵 外卖开通了！营业时留意手机');
  }

  function buyPlat(id) {
    var pf = PLAT[id]; if (!pf || !save.delivery || save.platforms.indexOf(id) >= 0 || stars() < (pf.stars || 0)) return;
    if (!canSpend(pf.cost || 0)) { toast(spendReason(pf.cost || 0)); return; }
    save.money -= pf.cost || 0; save.platforms.push(id);
    sfx('perfect');
    afterSpend(pf.icon + ' 入驻' + pf.name + '，外卖单会更多！');
  }
  function flowHtml() {
    var chips = [
      ['⚔️ 对手', rivalMul()],
      ['⭐ 口碑', 1 + 0.15 * stars()], ['🏮 招牌', upgVal('spawn')], ['🏙️ 城市', num(cityOf().spawnMul, 1)],
      ['📜 菜单丰富', varietyMul()], ['🪑 店面容量', capacityMul()]
    ];
    return '<div class="hk-flow"><div class="hk-flow-h">客流指数 <b class="num">' + mul(flowMul()) + '</b></div><div class="hk-chips">' +
      chips.map(function (c) { return '<span class="chip num">' + c[0] + ' ' + mul(c[1]) + '</span>'; }).join('') +
      '</div><p class="hk-small hk-muted">每多上架 1 道菜客流 +4%，每多 1 张卡座客流 +20%。</p></div>';
  }
  // ---- 版图：开分店 ----
  function nextCity() {
    var used = save.branches.map(function (b) { return b.city; }).concat([save.city]);
    for (var i = 0; i < CITIES.length; i++) if (used.indexOf(CITIES[i].id) < 0) return CITIES[i];
    return null;
  }
  function leaveMgrCost() { return save.curMgr ? 0 : num(BRANCH.managerCost, 8000); }
  function expandCost(c) { return leaveMgrCost() + num(c.cost, 0); }
  function expandBlock(c) {
    if (!c) return '已开遍全国';
    if (stars() < BRANCH.needStars) return '本店口碑需达到 ' + BRANCH.needStars + ' 星（当前 ' + stars() + ' 星）';
    if (save.branches.length + 1 < (c.needBranches || 0)) return '需要 ' + c.needBranches + ' 家分店';
    return '';
  }
  function recentProfit() {
    var r = save.recent.slice(-3); if (!r.length) return 0;
    var t = 0; r.forEach(function (x) { t += x; }); return Math.max(0, Math.round(t / r.length));
  }
  function tabMap() {
    var c = nextCity(), block = expandBlock(c), inc = totalBranchIncome();
    var capital = CITIES.filter(function (x) { return x.capital; })[0] || CITIES[CITIES.length - 1];
    var capStars = save.city === capital.id ? stars() : (save.branches.some(function (b) { return b.city === capital.id; }) ? MAXSTARS : 0);
    var h = '<div class="hk-sec-title display">' + ic('map') + '连锁版图</div>' +
      '<div class="card hk-sec hk-chain"><div class="hk-statgrid">' +
      '<div><b class="num">' + (save.branches.length + 1) + '</b><span>门店</span></div>' +
      '<div><b class="num">' + money(inc) + '</b><span>每晚分红</span></div>' +
      '<div><b class="num">' + save.branches.length + '/' + CHAIN.branches + '</b><span>分店目标</span></div>' +
      '<div><b>' + (save.won ? '🏆' : capStars + '/' + CHAIN.capitalStars + '★') + '</b><span>' + esc(capital.short || capital.name) + '旗舰店</span></div></div>' +
      '<p class="hk-muted hk-small">终极目标：开出 ' + CHAIN.branches + ' 家分店，并把' + esc(capital.name) + '旗舰店做到 ' + CHAIN.capitalStars + ' 星。</p></div>';
    h += '<div class="hk-route">';
    CITIES.forEach(function (ct, i) {
      var br = null; save.branches.forEach(function (b, j) { if (b.city === ct.id) br = { b: b, j: j }; });
      var cur = ct.id === save.city, isNext = c && ct.id === c.id;
      var cls = cur ? 'is-cur' : br ? 'is-branch' : isNext ? 'is-next' : 'is-lock';
      var regional = RECIPES.filter(function (r) { return r.region === ct.id; });
      h += '<div class="card hk-city ' + cls + '"><div class="hk-city-pin">' + esc(ct.icon || '📍') + '</div><div class="hk-row-main">' +
        '<div class="hk-row-title">' + esc(ct.name) + (ct.capital ? ' <span class="chip hk-chip-yolk">首都</span>' : '') +
        (cur ? ' <span class="chip hk-chip-ok">经营中</span>' : br ? ' <span class="chip">分店</span>' : '') + '</div>' +
        '<div class="hk-row-sub">' + esc(ct.desc || '') + '</div>' +
        '<div class="hk-chips"><span class="chip num">售价 ' + mul(num(ct.priceMul, 1)) + '</span><span class="chip num">客流 ' + mul(num(ct.spawnMul, 1)) + '</span><span class="chip num">房租 ' + mul(num(ct.rentMul, 1)) + '</span>' +
        (regional.length ? '<span class="chip">地方菜 ' + regional.map(function (r) { return esc(r.icon); }).join('') + '</span>' : '') + '</div>';
      if (cur) {
        h += '<div class="hk-branch"><span>你正在亲自经营' + (save.curMgr ? '（店长' + esc(save.curMgr.name) + '暂时休息）' : '') + '</span>' + (save.rival ? '<span>对手：' + esc(save.rival.icon + save.rival.name) + (save.rival.acquired ? ' ✅已收购' : '') + '</span>' : '') + '</div>';
      } else if (br) {
        var b = br.b, M = b.manager, L = BRANCH.managerLevels || [];
        if (M) {
          var nl = L[(M.lvl | 0) + 1];
          h += '<div class="hk-mgr"><span class="hk-mgr-ic">' + (person(M.seed || 7, 'manager', 'happy', 40) || '🧑‍💼') + '</span><div class="hk-mgr-main"><b>店长 ' + esc(M.name) + '</b><span>能力 ' + mgrGrade(M.skill) + '（×' + M.skill + '） · Lv' + ((M.lvl | 0) + 1) + ' 分红 ' + pct(mgrShare(b)) + ' · 已营业 ' + (b.days | 0) + ' 天</span></div><b class="num hk-mgr-inc">+' + money(branchIncome(b)) + '/晚</b></div>';
          h += '<div class="hk-row-act hk-row-act-wide">' +
            (nl ? btnSpend('mgr-up', String(br.j), '培训 → 分红 ' + pct(num(nl.share, 0.5)) + ' ' + money(nl.cost || 0), nl.cost || 0) : '') +
            (ui.fireMgr === br.j ? '<span class="hk-inline-confirm"><span>解雇 ' + esc(M.name) + '？没店长时分店没有分红</span><button class="btn btn-sm btn-danger" data-act="mgr-fire-yes" data-id="' + br.j + '">解雇</button><button class="btn btn-sm" data-act="mgr-fire-no">取消</button></span>' : '<button class="btn btn-sm btn-ghost" data-act="mgr-fire" data-id="' + br.j + '">解雇店长</button>') +
            '</div>';
        } else {
          h += '<div class="hk-branch is-lock is-warn">' + (ic('warn') || '⚠️ ') + '没有店长，这家店今晚没有分红</div><div class="hk-row-act hk-row-act-wide">' + btnSpend('mgr-hire', String(br.j), '聘请新店长 ' + money(BRANCH.managerCost), BRANCH.managerCost) + '</div>';
        }
        var sc = leaveMgrCost();
        h += '<div class="hk-row-act hk-row-act-wide">' + (ui.switchArm === br.j
          ? '<span class="hk-inline-confirm"><span>回' + esc(ct.short || ct.name) + '店亲自经营？' + (sc ? '现在这家店要先请店长（' + money(sc) + '）' : '现在这家店交回店长') + '</span><button class="btn btn-sm btn-primary" data-act="switch-yes" data-id="' + br.j + '"' + (canSpend(sc) ? '' : ' disabled') + '>确定前往</button><button class="btn btn-sm" data-act="switch-no">取消</button></span>'
          : '<button class="btn btn-sm" data-act="switch" data-id="' + br.j + '">🚶 回这家店调整</button>') + '</div>';
      } else if (isNext) {
        var cost = expandCost(ct);
        if (block) h += '<div class="hk-branch is-lock">' + LOCK + esc(block) + '</div>';
        else {
          var est = recentProfit();
          h += '<div class="hk-expand-note">' + (save.curMgr ? '店长' + esc(save.curMgr.name) + '回来接管' : '聘请店长接管') + '「' + esc(cityOf().short || cityOf().name) + '店」，按近 3 天平均利润（约 ' + money(est) + '/天）× 店长能力 × 分红比例，每晚给你分红，分店越开越久分红越高。<br>你带着<b>现金、全部菜谱、设备和熟练度</b>去' + esc(ct.short || ct.name) + '从头开店：口碑、员工、店铺升级、外卖需要重新经营。</div>';
          h += '<div class="hk-row-act hk-row-act-wide">' + (ui.expandArm
            ? '<button class="btn btn-danger" data-act="expand-yes">确定开拓（' + money(cost) + '）</button><button class="btn btn-sm" data-act="expand-no">再想想</button>'
            : btnSpend('city-expand', ct.id, '🏗️ 开拓' + esc(ct.short || ct.name) + ' · ' + money(cost), cost)) + '</div>';
        }
      }
      h += '</div></div>';
      if (i < CITIES.length - 1) h += '<div class="hk-route-line" aria-hidden="true"></div>';
    });
    return h + '</div>';
  }
  var STORE_KEYS = ['rep', 'upgrades', 'staff', 'delivery', 'platforms', 'dstats', 'recent', 'storeDay', 'menu', 'rival'];
  function snapshotStore() { var o = {}; STORE_KEYS.forEach(function (k) { o[k] = JSON.parse(JSON.stringify(save[k] == null ? null : save[k])); }); return o; }
  function leaveCurrentStore() {
    var mgr = save.curMgr || newManager();
    save.branches.push({ city: save.city, base: recentProfit() > 0 ? recentProfit() : Math.max(200, save.curBase || 0), days: save.curDays | 0, total: save.curTotal || 0, manager: mgr, store: snapshotStore() });
    return mgr;
  }
  function loadStore(snap, cid, b) {
    var d = newSave();
    if (snap) STORE_KEYS.forEach(function (k) { save[k] = snap[k]; });
    else { // 旧存档里的分店没有保存细节：按开分店时的门槛给一个像样的底子
      save.rep = REPSTARS[Math.min(BRANCH.needStars, MAXSTARS)]; save.upgrades = {}; save.staff = []; save.delivery = false; save.platforms = [];
      save.dstats = d.dstats; save.recent = []; save.storeDay = 1; save.rival = null;
    }
    if (!save.rival) save.rival = newRival(cid);
    if (!Array.isArray(save.menu) || !save.menu.length) save.menu = defaultMenu(save.unlocked, upgVal('menuSlots'));
    save.menu = save.menu.filter(function (id) { return REC[id] && save.unlocked.indexOf(id) >= 0; }).slice(0, upgVal('menuSlots'));
    if (!menuFoods().length) save.menu = defaultMenu(save.unlocked, upgVal('menuSlots'));
    save.staff.forEach(function (x) { if (x.uid >= save.nextUid) save.nextUid = x.uid + 1; });
    save.city = cid;
    save.curMgr = b ? b.manager : null; save.curBase = b ? b.base : 0; save.curDays = b ? b.days : 0; save.curTotal = b ? b.total : 0;
    save.today = null;
  }
  function doSwitch(j) {
    ui.switchArm = null;
    var b = save.branches[+j]; if (!b) return;
    var cost = leaveMgrCost();
    if (!canSpend(cost)) { toast(spendReason(cost)); return; }
    save.money -= cost;
    var from = cityOf();
    var mgr = leaveCurrentStore();
    save.branches.splice(+j, 1);
    loadStore(b.store, b.city, b);
    persist();
    ui.tab = 'map';
    renderHub(false); window.scrollTo(0, 0);
    sfx('cash');
    toast('🚶 来到' + (cityOf().short || cityOf().name) + '店，' + (from.short || from.name) + '店交给' + mgr.name + '管', 'ok');
  }
  function doExpand() {
    ui.expandArm = false;
    var c = nextCity(); if (!c || expandBlock(c)) return;
    var cost = expandCost(c);
    if (!canSpend(cost)) { toast(spendReason(cost)); return; }
    var from = cityOf();
    save.money -= cost;
    leaveCurrentStore();
    var slots0 = C.startMenuSlots || 4;
    var foods = save.menu.filter(function (id) { return !isDrink(REC[id]); }), drinks = save.menu.filter(function (id) { return isDrink(REC[id]); });
    var m = []; while (m.length < slots0 && (foods.length || drinks.length)) { if (foods.length && (m.length % 2 === 0 || !drinks.length)) m.push(foods.shift()); else if (drinks.length) m.push(drinks.shift()); }
    save.rep = 0; save.upgrades = {}; save.staff = []; save.delivery = false; save.platforms = [];
    save.dstats = { orders: 0, delivered: 0, late: 0, income: 0 };
    save.recent = []; save.storeDay = 1; save.menu = m; save.rival = null;
    loadStore(snapshotStore(), c.id, null);
    checkAchievements(true);
    persist();
    ui.tab = 'map';
    renderHub(false); window.scrollTo(0, 0);
    sfx('perfect');
    var ov = el('div', 'overlay hk-center hk-celebrate');
    var conf = ''; for (var i = 0; i < 22; i++) conf += '<span class="hk-confetti" style="left:' + rnd(2, 96).toFixed(1) + '%;animation-delay:' + rnd(0, 0.5).toFixed(2) + 's;animation-duration:' + rnd(1.2, 2.2).toFixed(2) + 's">' + esc(pick(['🎉', '🏮', '✨', c.icon || '🏙️'])) + '</span>';
    ov.innerHTML = conf + '<div class="card hk-modal hk-cele-card"><div class="hk-cele-ic">' + esc(c.icon || '🏙️') + '</div><div class="display hk-modal-h">' + esc(c.short || c.name) + '分店开张！</div><p>' + esc(from.short || from.name) + '店已交给店长，每晚自动分红。随时可以在「版图」回去调整。</p><p class="hk-muted">' + esc(c.desc || '') + '</p>' +
      '<p class="hk-small">⚔️ 本地对手：' + esc(save.rival.icon + ' ' + save.rival.name) + '（实力 ' + '★'.repeat(save.rival.power) + '）</p>' +
      (RECIPES.some(function (r) { return r.region === c.id; }) ? '<p class="hk-small">🧪 研发页出现了新的地方菜。</p>' : '') +
      '<div class="hk-modal-btns"><button class="btn btn-primary btn-block" data-act="close-ov">开始新的征程</button></div></div>';
    app.firstChild.appendChild(ov);
  }
  function mgrUp(j) {
    var b = save.branches[+j]; if (!b || !b.manager) return;
    var nl = (BRANCH.managerLevels || [])[(b.manager.lvl | 0) + 1]; if (!nl) return;
    if (!canSpend(nl.cost || 0)) { toast(spendReason(nl.cost || 0)); return; }
    save.money -= nl.cost || 0; b.manager.lvl = (b.manager.lvl | 0) + 1;
    sfx('perfect');
    afterSpend('店长' + b.manager.name + '培训完成，分红提高到 ' + pct(mgrShare(b)));
  }
  function mgrFire(j) {
    ui.fireMgr = null;
    var b = save.branches[+j]; if (!b || !b.manager) return;
    var n = b.manager.name; b.manager = null;
    persist(); rerender(); toast(n + ' 被解雇了。记得请个新店长');
  }
  function mgrHire(j) {
    var b = save.branches[+j]; if (!b || b.manager) return;
    var cost = num(BRANCH.managerCost, 8000);
    if (!canSpend(cost)) { toast(spendReason(cost)); return; }
    save.money -= cost; b.manager = newManager();
    sfx('cash');
    afterSpend('新店长 ' + b.manager.name + ' 上任，能力 ' + mgrGrade(b.manager.skill));
  }
  function counterRival() {
    var a = save.today && save.today.rival; if (!a || a.countered) return;
    if (!canSpend(a.cost)) { toast(spendReason(a.cost)); return; }
    save.money -= a.cost; a.countered = true;
    sfx('cash'); persist(); rerender(); toast('化解了对手的' + RIVAL_ACTS[a.type].name, 'ok');
  }
  function buyRival() {
    if (!canBuyRival()) return;
    var c = rivalBuyCost(); if (!canSpend(c)) { toast(spendReason(c)); return; }
    save.money -= c; save.rival.acquired = true; if (save.today && save.today.rival) save.today.rival.countered = true;
    sfx('perfect'); persist(); rerender(); toast('🤝 收购了' + save.rival.name + '！客流 ×1.12', 'gold');
  }


  // ================================================================
  // 点击分发
  // ================================================================
  app.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    if (!t || !app.contains(t)) return;
    var act = t.dataset.act, id = t.dataset.id;
    if (act === 'phone-close' && t.classList.contains('overlay') && e.target !== t) return;
    if (t.disabled) return;
    if (saveAction(act, id, t, e)) return;
    switch (act) {
      case 'new': startNewGame(); break;
      case 'continue': continueGame(); break;
      case 'restart': ui.restartConfirm = true; rerender(); break;
      case 'restart-no': ui.restartConfirm = false; rerender(); break;
      case 'restart-yes': clearSave(); startNewGame(); break;
      case 'mute': initAudio(); cycleAudio(); break;
      case 'open': openShop(); break;
      case 'to-hub': enterHub(); break;
      case 'start-day': enterMorning(); break;
      case 'menu-toggle': ui.justMenu = id; toggleMenu(id); ui.justMenu = null; break;
      case 'tab': ui.tab = id; ui.fireConfirm = null; ui.expandArm = false; ui.fireMgr = null; ui.switchArm = null; renderHub(false); window.scrollTo(0, 0); break;
      case 'hire': hire(id); break;
      case 'upstaff': upStaff(id); break;
      case 'fire': ui.fireConfirm = +id; rerender(); break;
      case 'fire-no': ui.fireConfirm = null; rerender(); break;
      case 'fire-yes': fire(id); break;
      case 'expand': ui.expanded[id] = !ui.expanded[id]; rerender(); break;
      case 'research': research(id); break;
      case 'equip': buyEquip(id); break;
      case 'upg': buyUpg(id); break;
      case 'del-unlock': unlockDelivery(); break;
      case 'plat': buyPlat(id); break;
      case 'city-expand': ui.expandArm = true; rerender(); break;
      case 'expand-no': ui.expandArm = false; rerender(); break;
      case 'expand-yes': doExpand(); break;
      case 'mgr-up': mgrUp(id); break;
      case 'mgr-fire': ui.fireMgr = +id; rerender(); break;
      case 'mgr-fire-no': ui.fireMgr = null; rerender(); break;
      case 'mgr-fire-yes': mgrFire(id); break;
      case 'mgr-hire': mgrHire(id); break;
      case 'switch': ui.switchArm = +id; rerender(); break;
      case 'switch-no': ui.switchArm = null; rerender(); break;
      case 'switch-yes': doSwitch(id); break;
      case 'rival-counter': counterRival(); break;
      case 'rival-buy': buyRival(); break;
      case 'cele-list': { var ov = t.closest('.overlay'); if (ov) ov.remove(); if (save.menu.indexOf(id) < 0) toggleMenu(id); toast('已上架', 'ok'); break; }
      case 'close-ov': { var o2 = t.closest('.overlay'); if (o2) o2.remove(); break; }
      case 'save-tab': ui.saveTab = id; ui.armed = null; ui.saveMsg = ''; renderSaveOv(); break;
      case 'settle-skip': if (t._finish) t._finish(); break;
      // 营业
      case 'pause': pauseGame(); break;
      case 'resume': resumeGame(); break;
      case 'totitle': if (run) { run.token = null; } closeCook(true); mgPause(false); run = null; paused = false; renderTitle(); break;
      case 'phone': openPhone(); break;
      case 'phone-close': closePhone(); break;
      case 'table': if (run && !paused) tableTap(+t.dataset.i); break;
      case 'staff': if (run && !paused) catchSlacker(t.dataset.uid); break;
      case 'cook': if (run && !paused) playerCook(t.dataset.tid, t.dataset.uid); break;
      case 'serve': if (run && !paused) { var tk = findTicket(t.dataset.tid); if (tk && tk.party) serve(tk.party); } break;
      case 'pack': if (run && !paused) playerPack(t.dataset.tid); break;
      case 'send': if (run && !paused) { var dk = findTicket(t.dataset.tid); if (dk) sendDelivery(dk); } break;
    }
  });
  app.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute && e.target.getAttribute('role') === 'button') { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    var tg = e.target, typing = !!tg && (tg.tagName === 'TEXTAREA' || tg.tagName === 'INPUT' || tg.isContentEditable);
    var toggle = function () { if (paused) resumeGame(); else pauseGame(); };
    if (e.key === 'Escape') {
      if (app.querySelector('.hk-save-ov')) { closeSaveOv(); return; }
      var cel = app.querySelector('.hk-celebrate'); if (cel) { cel.remove(); return; }
      if (phase !== 'biz' || !run) return;
      if (V.phone) { closePhone(); return; }
      toggle();
    } else if ((e.key === 'p' || e.key === 'P') && !typing && phase === 'biz' && run) toggle();
  });
  // 屏幕转向或者窗口变了大小：提示条的位置跟着 HUD 走
  window.addEventListener('resize', function () { if (phase === 'biz' && V.hud) { try { fx.style.setProperty('--hud-h', Math.round(V.hud.getBoundingClientRect().bottom) + 'px'); fitCookSheet(); } catch (e) { } } });
  function tableTap(i) {
    var p = run.tables[i]; if (!p) { if (run.dirty[i]) playerClean(i); return; }
    var te = V.tableEls[i];
    if (p.state === 'order') { takeOrder(p); if (p.ticket) ui.showTicket = p.ticket.id; }
    else if (p.state === 'wait') {
      if (ready(p.ticket)) serve(p);
      else {
        var s = V.slips.get(p.ticket.id);
        if (s) {
          s.classList.remove('is-flash'); void s.offsetWidth; s.classList.add('is-flash');
          try { s.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' }); } catch (e) { }
        }
        floatText(te, '菜还没好', 'is-info');
      }
    } else if (p.state === 'pay') collect(p);
    else if (p.state === 'eat') floatText(te, '客人还在吃', 'is-info');
  }

  // ================================================================
  // 调试接口
  // ================================================================
  window.Game = {
    get state() { return { phase: phase, save: save, run: run, speed: speed, paused: paused }; },
    skipDay: function () {
      if (phase === 'biz' && run) { endDay(true); return; }
      if (!save) { save = newSave(); }
      if (phase !== 'morning') enterMorning();
      openShop();
      if (run) endDay(true);
    },
    addMoney: function (n) { if (!save) return; save.money += +n || 0; persist(); rerender(); },
    addRep: function (n) { if (!save) return; save.rep = Math.max(0, save.rep + (+n || 0)); persist(); rerender(); },
    setSpeed: function (x) { speed = clamp(+x || 1, 0.1, 50); return speed; },
    pause: pauseGame, resume: resumeGame,
    newGame: startNewGame,
    toHub: function () { if (save && phase !== 'biz') enterHub(); },
    spawn: function () { if (run) trySpawn(); },
    // 给 dev/ 里的截图脚本用：打开和关上真的「亲手做」弹层
    cookSheet: function (title, sub) { return openCookSheet(title, sub); },
    closeCook: function () { closeCook(true); }
  };

  // where the player is, for a note to the maker (feedback/feedback.js puts it into words)
  if (window.FB) FB.at = function () { return { on: phase, day: save ? save.day : 0, bank: save ? Math.round(save.money) : 0, tables: run ? run.tables.length : 0, waiting: run && run.queue ? run.queue.length : 0 }; };

  // ================================================================
  // 启动
  // ================================================================
  try { if (MG() && typeof MG().setSound === 'function') MG().setSound(!muted); } catch (e) { }
  renderTitle();
})();

