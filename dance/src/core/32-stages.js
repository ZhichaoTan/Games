/* The campaign: DN.CHAPTERS (7) and DN.STAGES (42, in order; the star chapter came later, stands at the end of the lists so that saved stars keep their stages, and opens early), goals and their words, coins and prices. */
(function () {
  'use strict';
  const DN = globalThis.DN, n2 = (zh, en) => ({ zh, en });
  DN.words({
    zh: { g_beat: '战胜{0}', g_clear: '跳完整首歌', g_grade: '评级达到 {0}', g_combo: '连击达到 {0}', g_px: '连续 {0} 个完美', g_perfect: '拿到 {0} 个完美', g_miss: '漏掉不超过 {0} 个', g_miss0: '一个都不漏', g_fin: '{0} 个收尾动作拿到完美', g_fin1: '收尾动作拿到完美', g_finall: '收尾动作全部完美', g_fever: '进入 {0} 次全场沸腾', g_fever1: '进入一次全场沸腾', g_wrong: '按错不超过 {0} 次',
      mod_hidden: '隐身', mod_fast: '加速', mod_rev: '反向键', mod_small: '小圆圈', mod_mirror: '镜像', modx_hidden: '音符到判定线前会消失', modx_fast: '音符来得更快', modx_rev: '红色箭头要按相反方向', modx_small: '圆圈更小', modx_mirror: '左右互换',
      c_song: '表演', c_grade: '评级', c_full: '全连', c_all: '全部完美', c_win: '胜利', c_star: '新星星', c_first: '首次过关', c_online: '联机' },
    en: { g_beat: 'Beat {0}', g_clear: 'Finish the song', g_grade: 'Grade {0} or better', g_combo: '{0} combo', g_px: '{0} PERFECTs in a row', g_perfect: '{0} PERFECTs', g_miss: 'At most {0} MISSes', g_miss0: 'No MISS', g_fin: 'PERFECT on {0} finish moves', g_fin1: 'PERFECT on a finish move', g_finall: 'PERFECT on every finish move', g_fever: 'Reach fever {0} times', g_fever1: 'Reach fever', g_wrong: 'At most {0} wrong keys',
      mod_hidden: 'Hidden', mod_fast: 'Fast', mod_rev: 'Reversed keys', mod_small: 'Small circles', mod_mirror: 'Mirror', modx_hidden: 'Notes fade before the line', modx_fast: 'Notes come faster', modx_rev: 'Red arrows: press the opposite way', modx_small: 'Smaller circles', modx_mirror: 'Left and right are swapped',
      c_song: 'Show', c_grade: 'Grade', c_full: 'Full combo', c_all: 'All PERFECT', c_win: 'Win', c_star: 'New stars', c_first: 'First clear', c_online: 'Online' } });

  DN.CHAPTERS = [
    { name: n2('街角', 'Street Corner'), need: 0 }, { name: n2('地铁站', 'Subway'), need: 8 }, { name: n2('天台', 'Rooftop'), need: 19 },
    { name: n2('霓虹街', 'Neon Street'), need: 32 }, { name: n2('海边音乐节', 'Seaside Festival'), need: 46 }, { name: n2('总决赛', 'Grand Final'), need: 62 }, { name: n2('天文馆', 'Planetarium'), need: 3, tag: n2('星', 'S') }];
  const FOE = { qi: [n2('小七', 'Seven'), 0], hao: [n2('阿浩', 'Hao'), 1], lin: [n2('琳达', 'Linda'), 2], kai: [n2('凯文', 'Kevin'), 3], mo: [n2('墨墨', 'Momo'), 4], ye: [n2('夜枭', 'Night Owl'), 5], xing: [n2('星野', 'Stella'), 2], lei: [n2('雷震', 'Thunder'), 3], king: [n2('舞王零', 'Zero'), 5] };
  /* name, song (0 easiest .. 1 hardest of the list), mode, lv, opponent and skill, mod, goals. combo / px / perfect are shares of the whole chart and become round numbers */
  const c = 'classic', f = 'fall', b = 'bubble', s = 'star';
  const RAW = [[
    [n2('第一步', 'First Step'), 0, c, 0, 0, 0, 0, { clear: 1, combo: .2, fever: 1 }],
    [n2('踩住节拍', 'On the Beat'), .1, f, 0, 0, 0, 0, { clear: 1, combo: .15, grade: 'B' }],
    [n2('跟着圆圈', 'Follow the Circles'), .2, b, 0, 0, 0, 0, { clear: 1, combo: .15, grade: 'B' }],
    [n2('街角偶遇', 'A Chance Meeting'), .15, c, 0, 'qi', .4, 0, { beat: 1, px: .08, grade: 'B' }],
    [n2('热身赛', 'Warm-up'), .3, f, 0, 'hao', .7, 0, { beat: 1, combo: .25, grade: 'A' }],
    [n2('街角之王', 'King of the Corner'), .35, c, 0, 'hao', 1.1, 0, { beat: 1, fin: 1, combo: .4 }]], [
    [n2('末班车', 'Last Train'), .1, b, 0, 'lin', 1, 0, { beat: 1, combo: .25, grade: 'A' }],
    [n2('镜子墙', 'Wall of Mirrors'), .25, f, 0, 'qi', 1.2, { mirror: 1 }, { beat: 1, perfect: .4, grade: 'A' }],
    [n2('多一个键', 'One More Key'), 0, c, 1, 'lin', .8, 0, { beat: 1, combo: .25, fever: 1 }],
    [n2('换乘', 'Change Lines'), .4, b, 0, 'kai', 1.5, 0, { beat: 1, px: .08, miss: 3 }],
    [n2('快车', 'Express'), .45, f, 0, 'kai', 1.7, { fast: 1.3 }, { beat: 1, combo: .4, fever: 2 }],
    [n2('站台对决', 'Platform Showdown'), .15, c, 1, 'kai', 1.4, 0, { beat: 1, fin: 1, grade: 'A' }]], [
    [n2('晚风', 'Evening Breeze'), .1, f, 1, 'mo', 1.4, 0, { beat: 1, combo: .2, grade: 'A' }],
    [n2('看清楚再按', 'Look Twice'), .2, c, 1, 'mo', 1.6, { rev: 1 }, { beat: 1, wrong: 12, combo: .3 }],
    [n2('城市灯火', 'City Lights'), .15, b, 1, 'lin', 1.7, 0, { beat: 1, combo: .25, fever: 2 }],
    [n2('水塔下', 'Under the Water Tower'), .35, f, 1, 'hao', 1.9, 0, { beat: 1, perfect: .5, miss: 8 }],
    [n2('小目标', 'Small Targets'), .3, b, 1, 'qi', 1.9, { small: 1 }, { beat: 1, px: .06, grade: 'A' }],
    [n2('天台之夜', 'Rooftop Night'), .5, c, 1, 'mo', 2.2, 0, { beat: 1, fin: 2, grade: 'S' }]], [
    [n2('招牌亮了', 'Signs On'), .55, f, 1, 'kai', 2.2, 0, { beat: 1, combo: .3, grade: 'S' }],
    [n2('看不见的线', 'Now You See It'), .4, f, 1, 'ye', 2.2, { hidden: 1 }, { beat: 1, combo: .25, grade: 'A' }],
    [n2('反着来', 'The Other Way'), .6, c, 1, 'ye', 2.4, { rev: 1 }, { beat: 1, px: .1, wrong: 8 }],
    [n2('雨后街道', 'After the Rain'), .5, b, 1, 'xing', 2.5, 0, { beat: 1, fever: 3, miss: 4 }],
    [n2('快节奏', 'Rush Hour'), .7, f, 1, 'lei', 2.6, { fast: 1.3 }, { beat: 1, perfect: .6, combo: .4 }],
    [n2('夜枭', 'Night Owl'), .75, c, 1, 'ye', 2.9, 0, { beat: 1, fin: 3, miss: 1 }]], [
    [n2('开场', 'Opening Act'), .3, c, 2, 'xing', 2, 0, { beat: 1, combo: .25, grade: 'A' }],
    [n2('浪花', 'Spray'), .3, b, 2, 'mo', 2.2, 0, { beat: 1, combo: .2, grade: 'A' }],
    [n2('沙滩鼓点', 'Beach Drums'), .4, f, 2, 'lei', 2.3, 0, { beat: 1, fever: 2, grade: 'A' }],
    [n2('潮汐', 'Tides'), .65, b, 1, 'xing', 3, { hidden: 1, small: 1 }, { beat: 1, px: .08, grade: 'S' }],
    [n2('主舞台', 'Main Stage'), .6, f, 2, 'lei', 2.7, { mirror: 1 }, { beat: 1, combo: .25, perfect: .6 }],
    [n2('雷震', 'Thunder'), .7, c, 2, 'lei', 2.9, 0, { beat: 1, fin: 2, grade: 'S' }]], [
    [n2('八强', 'Quarter-final'), .7, f, 2, 'kai', 3, 0, { beat: 1, combo: .3, grade: 'S' }],
    [n2('四强', 'Semi-final'), .75, b, 2, 'xing', 3.2, 0, { beat: 1, fever: 3, miss: 5 }],
    [n2('红色警报', 'Red Alert'), .85, c, 2, 'ye', 3.3, { rev: 1 }, { beat: 1, px: .12, wrong: 6 }],
    [n2('最后的考验', 'The Last Test'), .8, b, 2, 'mo', 3.5, { small: 1, fast: 1.15 }, { beat: 1, combo: .35, grade: 'S' }],
    [n2('决赛前夜', 'The Night Before'), .9, f, 2, 'lei', 3.7, { hidden: 1 }, { beat: 1, perfect: .75, grade: 'SS' }],
    [n2('舞王', 'The Champion'), 1, c, 2, 'king', 4, 0, { beat: 1, fin: 'all', miss: 0 }]], [
    [n2('第一颗星', 'First Star'), .05, s, 0, 0, 0, 0, { clear: 1, combo: .15, grade: 'B' }],
    [n2('按住光带', 'Hold the Light'), .25, s, 0, 'qi', .5, 0, { beat: 1, combo: .25, fever: 1 }],
    [n2('流星雨', 'Meteor Shower'), .4, s, 0, 'hao', 1.1, { fast: 1.25 }, { beat: 1, px: .08, grade: 'A' }],
    [n2('双子座', 'Gemini'), .3, s, 1, 'xing', 1.6, { mirror: 1 }, { beat: 1, combo: .25, miss: 8 }],
    [n2('云层后面', 'Behind the Clouds'), .55, s, 1, 'ye', 2.2, { hidden: 1 }, { beat: 1, perfect: .5, grade: 'A' }],
    [n2('银河', 'Milky Way'), .5, s, 2, 'xing', 2.7, 0, { beat: 1, combo: .25, grade: 'S' }]]];

  const nice = v => v >= 60 ? Math.round(v / 10) * 10 : v >= 18 ? Math.round(v / 5) * 5 : Math.max(3, Math.round(v));
  DN.stageChart = (s, aspect) => DN.Chart.make(s.song, s.mode, s.lv, { seed: s.id, mod: s.mod, aspect });
  /* the songs come from the list in order of their stars, so the campaign also works when songs are added */
  DN.makeStages = songs => {
    const by = songs.map((s, i) => [s, i]).sort((x, y) => x[0].lv.reduce((a, b) => a + b, 0) - y[0].lv.reduce((a, b) => a + b, 0) || x[1] - y[1]).map(x => x[0]), out = []; let was = null;
    RAW.forEach((ch, ci) => ch.forEach((r, i) => {
      let k = Math.round(r[1] * (by.length - 1)); if (by[k] === was && by.length > 1) k = k + 1 < by.length ? k + 1 : k - 1; was = by[k];
      const s = { id: (ci + 1) + '-' + (i + 1), i: out.length, ch: ci, n: i, name: r[0], song: by[k], mode: r[2], lv: r[3], foe: r[4] ? { id: r[4], name: FOE[r[4]][0], dancer: FOE[r[4]][1], skill: r[5] } : null, mod: r[6] || {}, boss: i === 5 }; let goals = null;
      Object.defineProperty(s, 'goals', { enumerable: true, get() {           // made when first asked for: the numbers need the chart
        if (goals) return goals; const c = DN.stageChart(s), T = c.total, fins = c.rounds ? c.rounds.filter(x => x.fin).length : 0;
        return goals = Object.keys(r[7]).map(k => { const v = r[7][k]; return { k, v: k === 'combo' || k === 'perfect' ? nice(v * T) : k === 'px' ? Math.max(3, Math.min(12, Math.round(v * T))) : k === 'fin' ? v === 'all' ? fins : Math.min(v, fins) : k === 'fever' ? Math.min(v, Math.max(1, Math.floor(c.total / 18))) : v, all: v === 'all' || undefined }; });
      } });
      out.push(s);
    }));
    return out;
  };
  DN.STAGES = DN.SONGS && DN.SONGS.length ? DN.makeStages(DN.SONGS) : [];
  DN.goalText = (stage, g) => g.k === 'beat' ? DN.T('g_beat', DN.name(stage.foe.name)) : g.k === 'miss' && !g.v ? DN.T('g_miss0') : g.k === 'fin' && g.all ? DN.T('g_finall') : (g.k === 'fin' || g.k === 'fever') && g.v === 1 ? DN.T('g_' + g.k + '1') : DN.T('g_' + g.k, g.v);
  /* result as from DN.Judge, plus win: true (or rank: 1) when the opponent was beaten */
  DN.goalMet = (g, r) => {
    const done = r.judged >= r.total && !r.dead; if (!done) return false;
    switch (g.k) {
      case 'beat': return r.win === true || r.rank === 1; case 'clear': return true; case 'grade': return DN.GRADES.indexOf(r.grade) <= DN.GRADES.indexOf(g.v); case 'combo': return r.best >= g.v; case 'px': return r.px >= g.v;
      case 'perfect': return r.counts.perfect >= g.v; case 'miss': return r.counts.miss <= g.v; case 'fin': return r.finPerfect >= g.v; case 'fever': return r.fevers >= g.v; case 'wrong': return r.wrong <= g.v && r.counts.miss <= r.total * .25;   // standing still is not a clean run
    } return false;
  };
  DN.stageCheck = (stage, r) => stage.goals.map(g => DN.goalMet(g, r));
  /* stars: { '1-1': 3, ... }. A chapter opens with enough stars, a stage when the one before has at least one */
  DN.stageNo = s => { const c = DN.CHAPTERS[s.ch]; return c.tag ? DN.name(c.tag) + '-' + (s.n + 1) : s.id; };   // what the player reads
  DN.starSum = stars => { let n = 0; for (const s of DN.STAGES) n += stars[s.id] || 0; return n; };
  DN.stageOpen = (stage, stars) => DN.starSum(stars) >= DN.CHAPTERS[stage.ch].need && (stage.n === 0 || (stars[DN.STAGES[stage.i - 1].id] || 0) > 0);

  /* coins: ctx { win, stars: new stars of this run, first: first clear of the stage, online: number of other people }. coinList gives the rows for the result screen, coins the sum. A usual song brings 50 to 90 */
  DN.PRICES = { colour: 120, cheap: 250, mid: 600, good: 1200, top: 2500 };
  DN.coinList = (r, ctx) => {
    ctx = ctx || {}; const L = [], add = (k, n) => { n = Math.round(n); if (n > 0) L.push({ k, name: DN.T('c_' + k), n }); }, part = r.total ? r.judged / r.total : 0; if (part < .5 || !(r.acc > .05)) return L;
    add('song', (12 + 45 * r.acc) * [.8, 1, 1.25][r.lv] * part); if (part < 1) return L; add('grade', { SSS: 30, SS: 22, S: 15, A: 8, B: 3 }[r.grade] || 0); if (r.all) add('all', 40); else if (r.full) add('full', 15);
    if (ctx.win) add('win', 12); if (ctx.online) add('online', 6 + 3 * Math.min(5, ctx.online)); if (ctx.stars) add('star', 30 * ctx.stars); if (ctx.first) add('first', 40); return L;
  };
  DN.coins = (r, ctx) => DN.coinList(r, ctx).reduce((a, x) => a + x.n, 0);
})();
