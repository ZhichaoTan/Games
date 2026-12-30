/* Words about records, and about what an animal is good and less good at. */
(function () {
  'use strict';
  const T = TT.T;
  Object.assign(T.D, {
    recs: ['纪录', 'Records'], recsAll: ['看所有纪录', 'All records'], recMine: ['我的纪录', 'My record'], recRoom: ['房间纪录', 'Room record'], recRoomNew: ['房间新纪录', 'New room record'], recNone: ['还没有纪录', 'No record yet'], recFirst: ['第一次跑', 'First run'],
    recD: ['每条路、每种速度，都分开算最快的一次。', 'The fastest run is kept for every track and every speed.'], recRoomD: ['房间纪录是来过这个房间的人里，跑得最快的一次。点一条路，看每个人的纪录。', 'The room record is the fastest run of everybody who has been in this room. Tap a track to see the record of each person.'], recPlain: ['普通赛跑', 'Plain race'],
    recUp: ['比自己的纪录快 {0} 秒', '{0} s ahead of your record'], recDown: ['比自己的纪录慢 {0} 秒', '{0} s behind your record'], recFast: ['快了 {0} 秒', '{0} s faster'], recSlow: ['慢了 {0} 秒', '{0} s slower'], recSame: ['和自己的纪录一样快', 'Level with your record'],
    trGood: ['强项：', 'Good: '], trBad: ['短板：', 'Weak: '], tr_acc: ['起步', 'Start'], tr_turn: ['转弯', 'Bends'], tr_wt: ['力气', 'Strength'], tr_dash: ['冲刺', 'Dash'],
    trG_acc: ['起步快', 'quick off the line'], trG_turn: ['转弯灵巧', 'nimble in bends'], trG_wt: ['能挤开别人', 'pushes others aside'], trG_dash: ['冲刺久', 'long dashes'], trG_small: ['身子小，好躲路障', 'small, so dodging is easy'], trG_firm: ['撞到东西慢得少', 'loses little speed in a crash'], trG_wool: ['羊毛能挡一次撞', 'its wool takes one hit'], trG_air: ['每次落地都会快一下', 'a push after every landing'],
    trB_acc: ['起步慢', 'slow off the line'], trB_turn: ['转弯慢', 'wide in bends'], trB_wt: ['容易被挤开', 'easily pushed aside'], trB_dash: ['冲刺短', 'short dashes'], trB_soft: ['撞一下慢很多', 'loses more speed in a crash'], trB_large: ['身子大，难躲路障', 'big, so dodging is harder'],
    p_catch: ['落后加速', 'Catching up'], pD_catch: ['落后越多，跑得越快，升档也越快。追上以后就和大家一样', 'The further behind you are, the faster you run and shift up. Once you have caught up, all are equal again'],
  });
})();
