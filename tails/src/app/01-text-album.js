/* The words of the album of badges. */
(function () {
  'use strict';
  const T = TT.T;
  Object.assign(T.D, {
    badges: ['徽章', 'Badges'], photos: ['照片', 'Photos'], bdNew: ['新徽章', 'New badge'], bdNewN: ['新徽章：{0} 枚', 'New badges: {0}'],
    bp_race: ['赛场', 'Racing'], bp_move: ['身手', 'Moves'], bp_way: ['玩法', 'Ways to play'], bp_flat: ['平面版', 'Flat track'], bp_coll: ['收藏', 'Collection'], bp_time: ['难忘时刻', 'Moments'],
    bdFrame: ['集满这一页，开放一个照片相框', 'Fill this page to open a photo frame'], bdFrameOk: ['集满了，新的照片相框已开放', 'Complete: a new photo frame is open'],
    bdG1: ['铜', 'Bronze'], bdG2: ['银', 'Silver'], bdG3: ['金', 'Gold'],
    /* racing */
    bd_win: ['第一名', 'First place'], bdD_win: ['拿 {0} 次第一名', 'Win {0}×'], bd_top: ['前三名', 'Top three'], bdD_top: ['跑进前三名 {0} 次', 'Finish in the top three {0}×'], bd_clean: ['一次不摔', 'No falls'], bdD_clean: ['一次不摔跑完 {0} 场', 'Races without a fall: {0}'], bd_back: ['后来居上', 'Come from behind'], bdD_back: ['从最后一名追到第一名，{0} 次', 'From last place to first: {0}×'],
    bd_close: ['险胜', 'Close finish'], bdD_close: ['只快不到半秒拿第一名，{0} 次', 'Win by less than half a second: {0}×'], bd_fast: ['飞快', 'Full speed'], bdD_fast: ['用“快”或更快的速度跑完 {0} 场', 'Races on Fast or above: {0}'], bd_strong: ['打败强手', 'Strong rivals'], bdD_strong: ['对手是“闪电”或更快时，跑进前三名 {0} 次', 'Top three against Lightning or faster: {0}×'], bd_dist: ['跑得远', 'Long distance'], bdD_dist: ['一共跑 {0} 公里', 'Run {0} km in all'],
    /* moves */
    bd_drift: ['漂移', 'Drifts'], bdD_drift: ['漂移加速 {0} 次', '{0} drift boosts'], bd_trick: ['空中转身', 'Tricks'], bdD_trick: ['空中转身 {0} 次', 'Land {0} tricks'], bd_near: ['擦身而过', 'Close calls'], bdD_near: ['擦身而过 {0} 次', '{0} close calls'], bd_skill: ['用技能', 'Skills'], bdD_skill: ['用 {0} 次技能', 'Use your skill {0}×'],
    bd_hit: ['打得准', 'Good aim'], bdD_hit: ['用道具打中对手 {0} 次', 'Hit {0} runners with items'], bd_dash: ['冲刺', 'Dashes'], bdD_dash: ['冲刺 {0} 次', 'Dash {0}×'], bd_hoop: ['钻圈', 'Hoops'], bdD_hoop: ['钻 {0} 个圈', 'Jump through {0} hoops'], bd_ride: ['滑索和木筏', 'Ropes and rafts'], bdD_ride: ['坐滑索或木筏 {0} 次', 'Ride ropes or rafts {0}×'],
    /* ways to play */
    bd_w_out: ['淘汰赛', 'Knockout'], bdD_w_out: ['淘汰赛拿 {0} 次第一名', 'Win {0} knockout races'], bd_w_crown: ['抢皇冠', 'Crown chase'], bdD_w_crown: ['抢皇冠拿 {0} 次第一名', 'Win {0} crown chases'], bd_w_snack: ['零食大赛', 'Snack contest'], bdD_w_snack: ['零食大赛拿 {0} 次第一名', 'Win {0} snack contests'], bd_w_team: ['组队赛', 'Team race'], bdD_w_team: ['组队赛你们队赢 {0} 场', 'Your team wins {0} team races'],
    bd_w_potato: ['热土豆', 'Hot potato'], bdD_w_potato: ['热土豆拿 {0} 次第一名', 'Win {0} hot potato races'], bd_boss: ['首领战', 'Giants'], bdD_boss: ['打赢首领 {0} 次', 'Beat a giant {0}×'], bd_chase: ['大南瓜追逐', 'Giant pumpkin'], bdD_chase: ['大南瓜追逐一次跑到 {0} 米', 'Reach {0} m ahead of the giant pumpkin'], bd_endless: ['一直跑', 'Endless run'], bdD_endless: ['立体版一直跑，一次跑到 {0} 米', 'Reach {0} m in the 3D endless run'],
    /* the flat track */
    bd_fdist: ['平面版长跑', 'Flat distance'], bdD_fdist: ['在平面版一共跑 {0} 公里', 'Run {0} km on the flat track'], bd_fwin: ['平面版第一名', 'Flat winner'], bdD_fwin: ['在平面版拿 {0} 次第一名', 'Win {0} flat races'], bd_fbest: ['平面版一直跑', 'Flat endless run'], bdD_fbest: ['平面版一直跑，一次跑到 {0} 米', 'Reach {0} m in one endless run on the flat track'], bd_fgiant: ['连赢首领', 'Giant after giant'], bdD_fgiant: ['平面版首领战，一次打赢 {0} 个首领', 'Beat {0} giants in one run on the flat track'],
    bd_fday: ['今天的跑道', 'Lane of the day'], bdD_fday: ['完成 {0} 次“今天的跑道”', 'Reach the goal of the lane of the day {0}×'], bd_fplace: ['跑遍各地', 'Sightseeing'], bdD_fplace: ['跑过 {0} 个平面场景', 'Visit {0} flat places'], bd_flook: ['四种跑法', 'Four ways to move'], bdD_flook: ['用过 {0} 种跑法：滚、跑、滑板、小车', 'Try {0} ways to move: roll, run, board, car'], bd_fsmash: ['撞开路障', 'Smash'], bdD_fsmash: ['在平面版撞开 {0} 个路障', 'Smash {0} obstacles on the flat track'],
    /* the collection */
    bd_pals: ['动物朋友', 'Animal friends'], bdD_pals: ['有 {0} 种动物', 'Have {0} animals'], bd_wear: ['衣柜', 'Wardrobe'], bdD_wear: ['有 {0} 件装扮', 'Own {0} pieces of clothing'], bd_sets: ['成套装扮', 'Full outfits'], bdD_sets: ['凑齐 {0} 套装扮', 'Complete {0} outfits'], bd_heart: ['最好的朋友', 'Best friends'], bdD_heart: ['和 {0} 种动物有五颗心', 'Five hearts with {0} animals'],
    bd_paws: ['爪印金币', 'Paw coins'], bdD_paws: ['找到 {0} 枚爪印金币', 'Find {0} paw coins'], bd_stars: ['星星', 'Stars'], bdD_stars: ['在地图上拿到 {0} 颗星', 'Win {0} stars on the map'], bd_ros: ['花结', 'Rosettes'], bdD_ros: ['得到 {0} 朵花结', 'Win {0} rosettes'], bd_eat: ['零食', 'Snacks'], bdD_eat: ['一共吃 {0} 个零食', 'Eat {0} snacks in all'],
    /* moments */
    bd_feast: ['大吃一场', 'Big feast'], bdD_feast: ['一场吃到 {0} 个零食', 'Eat {0} snacks in one race'], bd_pure: ['不用道具', 'No items'], bdD_pure: ['不用一个道具，拿第一名', 'Win without using an item'], bd_falls: ['摔了也不怕', 'Never give up'], bdD_falls: ['摔了 5 次，还是跑进前三名', 'Fall five times and still finish in the top three'], bd_dark: ['夜里跑', 'Night runner'], bdD_dark: ['在夜晚的赛道跑进前三名', 'Top three on a night track'],
    bd_pet: ['摸摸头', 'Good friend'], bdD_pet: ['在首页摸它 {0} 次', 'Pet your animal {0}× on the first page'], bd_fete: ['过节', 'Holiday'], bdD_fete: ['过节那天跑一场：元旦、春节、儿童节、万圣节、圣诞节', 'Race on a holiday: New Year, Spring Festival, Children’s Day, Halloween, Christmas'], bd_photo: ['第一张照片', 'First photo'], bdD_photo: ['给动物拍一张照片', 'Take a photo of your animals'], bd_pal: ['和朋友一起', 'With friends'], bdD_pal: ['和朋友联机跑一场', 'Race with a friend online'],
  });
})();
