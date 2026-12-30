/* The campaign: DN.CHAPTERS (8) and DN.STAGES (48, in order; the star chapter and New Year's Eve came later, stand at the end of the lists so that saved stars keep their stages, and open early), goals and their words, coins and prices. */
(function () {
  'use strict';
  const DN = globalThis.DN, n2 = (zh, en) => ({ zh, en });
  DN.words({
    zh: { g_beat: '战胜{0}', g_clear: '跳完整首歌', g_grade: '评级达到 {0}', g_combo: '连击达到 {0}', g_px: '连续 {0} 个完美', g_perfect: '拿到 {0} 个完美', g_miss: '漏掉不超过 {0} 个', g_miss0: '一个都不漏', g_miss1: '最多漏掉一个', g_live: '撑到最后，不出局', g_first: '拿到第一名', g_gold: '踩中 {0} 个金音符', g_hearts: '点亮 {0} 颗爱心', g_fin: '{0} 个收尾动作拿到完美', g_fin1: '收尾动作拿到完美', g_finall: '收尾动作全部完美', g_fever: '进入 {0} 次全场沸腾', g_fever1: '进入一次全场沸腾', g_wrong: '按错不超过 {0} 次',
      mod_hidden: '隐身', mod_fast: '加速', mod_rev: '反向键', mod_small: '小圆圈', mod_mirror: '镜像', modx_hidden: '音符到判定线前会消失', modx_fast: '音符来得更快', modx_rev: '红色箭头要按相反方向', modx_small: '圆圈更小', modx_mirror: '左右互换',
      c_song: '表演', c_grade: '评级', c_full: '全连', c_all: '全部完美', c_win: '胜利', c_star: '新星星', c_first: '首次过关', c_online: '联机' },
    en: { g_beat: 'Beat {0}', g_clear: 'Finish the song', g_grade: 'Grade {0} or better', g_combo: '{0} combo', g_px: '{0} PERFECTs in a row', g_perfect: '{0} PERFECTs', g_miss: 'At most {0} MISSes', g_miss0: 'No MISS', g_miss1: 'At most one MISS', g_live: 'Stay in until the end', g_first: 'Come first', g_gold: 'Hit {0} golden notes', g_hearts: 'Light {0} hearts', g_fin: 'PERFECT on {0} finish moves', g_fin1: 'PERFECT on a finish move', g_finall: 'PERFECT on every finish move', g_fever: 'Reach fever {0} times', g_fever1: 'Reach fever', g_wrong: 'At most {0} wrong keys',
      mod_hidden: 'Hidden', mod_fast: 'Fast', mod_rev: 'Reversed keys', mod_small: 'Small circles', mod_mirror: 'Mirror', modx_hidden: 'Notes fade before the line', modx_fast: 'Notes come faster', modx_rev: 'Red arrows: press the opposite way', modx_small: 'Smaller circles', modx_mirror: 'Left and right are swapped',
      c_song: 'Show', c_grade: 'Grade', c_full: 'Full combo', c_all: 'All PERFECT', c_win: 'Win', c_star: 'New stars', c_first: 'First clear', c_online: 'Online' } });

  /* need: stars that open it. scene: the place its shows are danced at (otherwise the place of the song). The numbers here and below come out of dev/balance/tour.js, which plays every stage with made-up casual people */
  DN.CHAPTERS = [
    { name: n2('街角', 'Street Corner'), need: 0 }, { name: n2('地铁站', 'Subway'), need: 7 }, { name: n2('天台', 'Rooftop'), need: 17 },
    { name: n2('霓虹街', 'Neon Street'), need: 28 }, { name: n2('海边音乐节', 'Seaside Festival'), need: 40 }, { name: n2('总决赛', 'Grand Final'), need: 53 }, { name: n2('天文馆', 'Planetarium'), need: 3, tag: n2('星', 'S'), scene: 'dome' }, { name: n2('跨年夜', "New Year's Eve"), need: 5, tag: n2('年', 'N'), scene: 'fest' }];
  const FOE = { qi: [n2('小七', 'Seven'), 0], hao: [n2('阿浩', 'Hao'), 1], lin: [n2('琳达', 'Linda'), 2], kai: [n2('凯文', 'Kevin'), 3], mo: [n2('墨墨', 'Momo'), 4], ye: [n2('夜枭', 'Night Owl'), 5], xing: [n2('星野', 'Stella'), 2], lei: [n2('雷震', 'Thunder'), 3], king: [n2('舞王零', 'Zero'), 5] };
  /* name, song (0 easiest .. 1 hardest of the eight old songs, or the id of a newer one with a stand-in), mode, lv, opponent and skill, mod, goals: the first is to pass, the second for most people, the third asks for practice.
     combo / px / perfect are shares of the whole chart and become round numbers. Last, for the evening of chapter 8: ex = extra rules (core/27-extras.js), more = further rivals, mate = the other one is a partner */
  const c = 'classic', f = 'fall', b = 'bubble', s = 'star';
  const RAW = [[
    [n2('第一步', 'First Step'), 0, c, 0, 0, 0, 0, { clear: 1, combo: .3, fever: 2 }],
    [n2('踩住节拍', 'On the Beat'), .1, f, 0, 0, 0, 0, { clear: 1, combo: .15, grade: 'A' }],
    [n2('跟着圆圈', 'Follow the Circles'), .2, b, 0, 0, 0, 0, { clear: 1, combo: .2, grade: 'A' }],
    [n2('街角偶遇', 'A Chance Meeting'), .15, c, 0, 'qi', .4, 0, { beat: 1, px: .1, grade: 'A' }],
    [n2('热身赛', 'Warm-up'), .3, f, 0, 'hao', .8, 0, { beat: 1, combo: .2, grade: 'A' }],
    [n2('街角之王', 'King of the Corner'), .35, c, 0, 'hao', .9, 0, { beat: 1, fin: 1, combo: .6 }]], [
    [n2('末班车', 'Last Train'), .1, b, 0, 'lin', 1.6, 0, { beat: 1, combo: .3, grade: 'S' }],
    [n2('镜子墙', 'Wall of Mirrors'), .25, f, 0, 'qi', 1.6, { mirror: 1 }, { beat: 1, perfect: .6, grade: 'A' }],
    [n2('多一个键', 'One More Key'), 0, c, 1, 'lin', .7, 0, { beat: 1, combo: .25, fever: 1 }],
    [n2('换乘', 'Change Lines'), .4, b, 0, 'kai', 1.9, 0, { beat: 1, px: .08, miss: 3 }],
    [n2('快车', 'Express'), .45, f, 0, 'kai', 1.7, { fast: 1.3 }, { beat: 1, combo: .25, fever: 4 }],
    [n2('站台对决', 'Platform Showdown'), .15, c, 1, 'kai', 1, 0, { beat: 1, fin: 1, combo: .3 }]], [
    [n2('晚风', 'Evening Breeze'), .1, f, 1, 'mo', 2, 0, { beat: 1, combo: .15, grade: 'A' }],
    [n2('看清楚再按', 'Look Twice'), .2, c, 0, 'mo', 1.6, { rev: 1 }, { beat: 1, wrong: 12, combo: .5 }],
    [n2('城市灯火', 'City Lights'), .15, b, 1, 'lin', 2.4, 0, { beat: 1, combo: .25, fever: 4 }],
    [n2('水塔下', 'Under the Water Tower'), .35, f, 1, 'hao', 2, 0, { beat: 1, perfect: .4, miss: 20 }],
    [n2('小目标', 'Small Targets'), .3, b, 1, 'qi', 2.5, { small: 1 }, { beat: 1, px: .07, grade: 'S' }],
    [n2('天台之夜', 'Rooftop Night'), .5, c, 1, 'mo', 1.6, 0, { beat: 1, fin: 1, grade: 'A' }]], [
    [n2('招牌亮了', 'Signs On'), .55, f, 1, 'kai', 2.3, 0, { beat: 1, combo: .12, perfect: .65 }],
    [n2('看不见的线', 'Now You See It'), .4, f, 1, 'ye', 1.9, { hidden: 1 }, { beat: 1, combo: .08, grade: 'A' }],
    [n2('反着来', 'The Other Way'), .6, c, 1, 'ye', 1.4, { rev: 1 }, { beat: 1, px: .07, wrong: 12 }],
    [n2('雨后街道', 'After the Rain'), .5, b, 1, 'xing', 3, 0, { beat: 1, fever: 4, miss: 6 }],
    [n2('快节奏', 'Rush Hour'), .7, f, 1, 'lei', 2.3, { fast: 1.3 }, { beat: 1, perfect: .5, combo: .15 }],
    [n2('夜枭', 'Night Owl'), .75, c, 1, 'ye', 2.2, 0, { beat: 1, fin: 2, miss: 5 }]], [
    [n2('开场', 'Opening Act'), .3, c, 1, 'xing', 2.1, 0, { beat: 1, combo: .25, grade: 'A' }],
    [n2('浪花', 'Spray'), .3, b, 2, 'mo', 2.8, 0, { beat: 1, combo: .1, grade: 'A' }],
    [n2('沙滩鼓点', 'Beach Drums'), .4, f, 2, 'lei', 2.4, 0, { beat: 1, fever: 2, grade: 'B' }],
    [n2('潮汐', 'Tides'), .65, b, 1, 'xing', 2.8, { hidden: 1, small: 1 }, { beat: 1, px: .065, grade: 'S' }],
    [n2('主舞台', 'Main Stage'), .6, f, 2, 'lei', 2.5, { mirror: 1 }, { beat: 1, combo: .04, perfect: .43 }],
    [n2('雷震', 'Thunder'), .7, c, 1, 'lei', 2, { rev: 1 }, { beat: 1, fin: 1, combo: .28 }]], [
    [n2('八强', 'Quarter-final'), .7, f, 2, 'kai', 2.6, 0, { beat: 1, combo: .05, perfect: .47 }],
    [n2('四强', 'Semi-final'), .75, b, 2, 'xing', 3.2, 0, { beat: 1, fever: 3, miss: 12 }],
    [n2('红色警报', 'Red Alert'), .85, c, 1, 'ye', 2.3, { rev: 1 }, { beat: 1, px: .08, wrong: 9 }],
    [n2('最后的考验', 'The Last Test'), .8, b, 2, 'mo', 3, { small: 1, fast: 1.15 }, { beat: 1, combo: .08, perfect: .62 }],
    [n2('决赛前夜', 'The Night Before'), .9, f, 2, 'lei', 2.25, { hidden: 1 }, { beat: 1, perfect: .28, grade: 'B' }],
    [n2('舞王', 'The Champion'), 1, c, 1, 'king', 3.3, 0, { beat: 1, fin: 2, miss: 1 }]], [
    [n2('第一颗星', 'First Star'), .05, s, 0, 0, 0, 0, { clear: 1, combo: .25, grade: 'A' }],
    [n2('按住光带', 'Hold the Light'), .25, s, 0, 'qi', .9, 0, { beat: 1, combo: .25, fever: 4 }],
    [n2('流星雨', 'Meteor Shower'), .4, s, 0, 'hao', 1.1, { fast: 1.25 }, { beat: 1, px: .08, grade: 'A' }],
    [n2('双子座', 'Gemini'), .3, s, 1, 'xing', 1.7, { mirror: 1 }, { beat: 1, combo: .12, miss: 20 }],
    [n2('云层后面', 'Behind the Clouds'), .55, s, 1, 'ye', 1.5, { hidden: 1 }, { beat: 1, perfect: .4, combo: .15 }],
    [n2('银河', 'Milky Way'), .5, s, 1, 'xing', 1.9, { fast: 1.2 }, { beat: 1, combo: .1, grade: 'A' }]], [
    [n2('金色的月亮', 'Golden Moon'), ['moon', .1], c, 0, 0, 0, 0, { clear: 1, combo: .35, gold: .75 }, { ex: { gold: 1 } }],
    [n2('街机厅', 'The Arcade'), ['coin', .4], f, 0, 'qi', 1.2, 0, { beat: 1, combo: .2, fever: 4 }, { ex: { items: 1 } }],
    [n2('撑过雪夜', 'Through the Snow'), ['snow', .3], b, 0, 0, 0, 0, { live: 1, combo: .3, miss: 4 }, { ex: { life: 1 } }],
    [n2('双人舞', 'Dance for Two'), ['moon', .1], s, 0, 'xing', 1.8, 0, { clear: 1, combo: .25, hearts: 4 }, { ex: { duo: 1 }, mate: 1 }],
    [n2('谁留到最后', 'Last One Standing'), ['orbit', .5], c, 0, 'hao', 1.2, 0, { first: 1, combo: .4, grade: 'A' }, { ex: { ko: 1 }, more: [['lin', .8], ['kai', .5]] }],
    [n2('零点', 'Midnight'), ['snow', .3], f, 1, 'king', 1.85, 0, { beat: 1, combo: .12, grade: 'A' }, { ex: { gold: 1, items: 1 } }]]];

  const nice = v => v >= 60 ? Math.round(v / 10) * 10 : v >= 18 ? Math.round(v / 5) * 5 : Math.max(3, Math.round(v));
  /* how many golden notes a chart has (a goal is a share of them) */
  const golds = c => DN.Extras ? DN.Extras.gold(c, c.song.id).size : 5;
  DN.stageChart = (s, aspect) => DN.Chart.make(s.song, s.mode, s.lv, { seed: s.id, mod: s.mod, aspect });
  /* the songs of the old chapters come from the list of the eight old songs in order of their stars; songs with `add` came later and never move them. A newer song that is missing gives its place to an old one */
  DN.makeStages = all => {
    const old = all.filter(s => !s.add), songs = old.length ? old : all, by = songs.map((s, i) => [s, i]).sort((x, y) => x[0].lv.reduce((a, b) => a + b, 0) - y[0].lv.reduce((a, b) => a + b, 0) || x[1] - y[1]).map(x => x[0]), out = []; let was = null;
    const one = (id, skill) => ({ id, name: FOE[id][0], dancer: FOE[id][1], skill });
    RAW.forEach((ch, ci) => ch.forEach((r, i) => {
      const X = r[8] || {}, own = Array.isArray(r[1]) ? all.find(s => s.id === r[1][0]) : null; let song = own; if (!song) { let k = Math.round((Array.isArray(r[1]) ? r[1][1] : r[1]) * (by.length - 1)); if (by[k] === was && by.length > 1) k = k + 1 < by.length ? k + 1 : k - 1; song = by[k]; } was = song;
      const foes = r[4] ? [one(r[4], r[5])].concat((X.more || []).map(m => one(m[0], m[1]))) : [];
      const s = { id: (ci + 1) + '-' + (i + 1), i: out.length, ch: ci, n: i, name: r[0], song, mode: r[2], lv: r[3], foe: foes[0] || null, foes, mod: r[6] || {}, boss: i === 5 }; if (X.ex) s.ex = X.ex; if (X.mate) s.mate = 1; let goals = null;
      Object.defineProperty(s, 'goals', { enumerable: true, get() {           // made when first asked for: the numbers need the chart
        if (goals) return goals; const c = DN.stageChart(s), T = c.total, fins = c.rounds ? c.rounds.filter(x => x.fin).length : 0;
        return goals = Object.keys(r[7]).map(k => { const v = r[7][k]; return { k, v: k === 'gold' ? Math.max(2, Math.round(v * golds(c))) : k === 'combo' || k === 'perfect' ? nice(v * T) : k === 'px' ? Math.max(3, Math.min(12, Math.round(v * T))) : k === 'fin' ? v === 'all' ? fins : Math.min(v, fins) : k === 'fever' ? Math.min(v, Math.max(1, Math.floor(c.total / 14))) : v, all: v === 'all' || undefined }; });
      } });
      out.push(s);
    }));
    return out;
  };
  DN.STAGES = DN.SONGS && DN.SONGS.length ? DN.makeStages(DN.SONGS) : [];
  DN.goalText = (stage, g) => g.k === 'beat' ? DN.T('g_beat', DN.name(stage.foe.name)) : g.k === 'miss' && g.v < 2 ? DN.T('g_miss' + g.v) : g.k === 'fin' && g.all ? DN.T('g_finall') : (g.k === 'fin' || g.k === 'fever') && g.v === 1 ? DN.T('g_' + g.k + '1') : DN.T('g_' + g.k, g.v);
  /* result as from DN.Judge, plus ex as from the game master of the extra rules (whoever is out of a survival song meets no goal), plus win: true (or rank: 1) when the opponent was beaten */
  DN.goalMet = (g, r) => {
    const x = r.ex || {}, done = r.judged >= r.total && !r.dead && !(x.life && x.life.out); if (!done) return false;
    switch (g.k) {
      case 'beat': case 'first': return r.win === true || r.rank === 1; case 'clear': case 'live': return true; case 'grade': return DN.GRADES.indexOf(r.grade) <= DN.GRADES.indexOf(g.v); case 'combo': return r.best >= g.v; case 'px': return r.px >= g.v;
      case 'perfect': return r.counts.perfect >= g.v; case 'miss': return r.counts.miss <= g.v; case 'fin': return r.finPerfect >= g.v; case 'fever': return r.fevers >= g.v; case 'gold': return !!x.gold && x.gold.got >= g.v; case 'hearts': return !!x.duo && x.duo.hearts >= g.v; case 'wrong': return r.wrong <= g.v && r.counts.miss <= r.total * .25;   // standing still is not a clean run
    } return false;
  };
  DN.stageCheck = (stage, r) => stage.goals.map(g => DN.goalMet(g, r));
  /* stars: { '1-1': 3, ... }. A chapter opens with enough stars, a stage when one of the two before it has at least one: nobody is stuck at a single stage */
  /* a rival who won several times in a row lets up a little, until beaten: fails are counted in the save (not when a song is left early). DN.foeSkill(stage, one of stage.foes) -> skill for the bot */
  DN.SAVE = DN.SAVE || {}; DN.SAVE.lost = { fresh: () => ({}), clean: v => { const o = {}; if (v && typeof v === 'object') for (const s of DN.STAGES) if (Number.isInteger(v[s.id]) && v[s.id] > 0) o[s.id] = Math.min(9, v[s.id]); return o; } };
  DN.ease = n => Math.min(1.2, .3 * Math.max(0, (n || 0) - 1)); DN.foeSkill = (s, f) => { const L = DN.Store && DN.Store.s && DN.Store.s.lost; return Math.max(0, f.skill - (s.mate || !L ? 0 : DN.ease(L[s.id]))); };
  DN.on('playdone', d => { const s = d && d.cfg && d.cfg.stage, L = DN.Store && DN.Store.s && DN.Store.s.lost; if (!s || !s.foe || s.mate || !L || !d.res) return; if (DN.goalMet(s.goals[0], d.res)) delete L[s.id]; else L[s.id] = Math.min(9, (L[s.id] || 0) + 1); });
  DN.stageTitle = s => { const c = DN.CHAPTERS[s.ch]; return c.tag ? DN.name(c.name) + ' ' + DN.T('stageN', s.n + 1) : DN.T('stageN', s.id); };   // the same in words
DN.stageNo = s => { const c = DN.CHAPTERS[s.ch]; return c.tag ? DN.name(c.tag) + '-' + (s.n + 1) : s.id; };   // what the player reads
  DN.starSum = stars => { let n = 0; for (const s of DN.STAGES) n += stars[s.id] || 0; return n; };
  DN.stageOpen = (stage, stars) => DN.starSum(stars) >= DN.CHAPTERS[stage.ch].need && (stage.n === 0 || (stars[DN.STAGES[stage.i - 1].id] || 0) > 0 || stage.n > 1 && (stars[DN.STAGES[stage.i - 2].id] || 0) > 0);

  /* coins: ctx { win, stars: new stars of this run, first: first clear of the stage, online: number of other people }. coinList gives the rows for the result screen, coins the sum. A usual song brings 50 to 90 */
  DN.PRICES = { colour: 120, cheap: 250, mid: 600, good: 1200, top: 2500 };
  DN.coinList = (r, ctx) => {
    ctx = ctx || {}; const L = [], add = (k, n) => { n = Math.round(n); if (n > 0) L.push({ k, name: DN.T('c_' + k), n }); }, part = r.total ? r.judged / r.total : 0; if (part < .5 || !(r.acc > .05)) return L;
    add('song', (12 + 45 * r.acc) * [.8, 1, 1.25][r.lv] * part); if (part < 1) return L; add('grade', { SSS: 30, SS: 22, S: 15, A: 8, B: 3 }[r.grade] || 0); if (r.all) add('all', 40); else if (r.full) add('full', 15);
    if (ctx.win) add('win', 12); if (ctx.online) add('online', 6 + 3 * Math.min(5, ctx.online)); if (ctx.stars) add('star', 30 * ctx.stars); if (ctx.first) add('first', 40); return L;
  };
  DN.coins = (r, ctx) => DN.coinList(r, ctx).reduce((a, x) => a + x.n, 0);
})();
