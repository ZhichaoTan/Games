/* Words for the room of friends: the page, the sheets, talking, what the animals do with each other, the way back. */
(function () {
  'use strict';
  const T = TT.T;
  Object.assign(T.D, {
    /* the row of buttons, and who is busy with what */
    rmAnimal: ['动物', 'Animal'], rmSkill: ['技能', 'Skill'], rmWear: ['穿戴', 'Clothes'], rmLook: ['走法', 'Moves'], rmAct: ['动作', 'Play'], rmTalk: ['聊天', 'Chat'],
    bzDress: ['在换装', 'dressing up'], bzTalk: ['在打字', 'typing'], bzSet: ['在改设置', 'in the settings'], bzRun: ['在比赛', 'racing'],
    rmHold: ['点一下先不开始', 'Tap to hold on'], rmOff: ['出发', 'Off we go'], rmLeave: ['离开', 'Leave'], rmBack: ['回房间', 'Room'], rmRun: ['比赛进行中', 'Race in progress'], rmSoon: ['{0} 点了开始，马上出发', '{0} pressed start. Here we go'], rmOnlyHost: ['现在只有房主能改', 'Only the host can change this now'], rmVote: ['开始时从大家想跑的里面抽', 'Drawn from your wishes'], rmTip: ['点地面走过去，点朋友的动物一起玩', 'Tap the ground to walk, tap a friend to play'],
    /* animal, skill, way to move */
    pkAnimal: ['换动物', 'Change animal'], pkSkill: ['换技能', 'Change skill'], pkLook: ['在平面版怎么走', 'How to move on the flat lane'], pkFree: ['在房间里，还没解锁的也能用', 'In the room you can also use ones you have not unlocked'], pkOwnOnly: ['这个房间只能用自己解锁的', 'In this room everybody uses only what they have unlocked'], pkTheirs: ['别的动物的技能', 'Skills of other animals'], pkMine: ['自己的和通用的', 'Its own and shared ones'], pkNoSkill: ['开了“{0}”，这场不用技能', 'With "{0}" switched on there are no skills in this race'],
    /* the map */
    pkMap: ['选赛道', 'Pick a track'], pkPlace: ['选地方', 'Pick a place'], pkWish: ['点一张想跑的，可以换', 'Tap the one you want to run. You can change it'],
    /* the settings of the room */
    setBots: ['空位最多来几个电脑选手', 'Computer runners in empty places, at most'], setNext: ['跑完一场，下一张图', 'The map after each race'], nx_: ['按顺序', 'In order'], nx_same: ['不变', 'Same'], nx_any: ['随机', 'Random'], nx_vote: ['大家选', 'Wishes'], setOpen: ['谁能改设置、点开始', 'Who can change settings and start'], setOpen1: ['大家都能', 'Everybody'], setOpen0: ['只有房主', 'Host only'], setFree: ['动物和技能', 'Animals and skills'], setFree1: ['全部能用', 'All of them'], setFree0: ['自己解锁的', 'Unlocked ones'],
    setMe: ['我自己的', 'Just for me'], setLate: ['让让大家，我晚几秒出发', 'Give the others a head start (seconds)'], setTeam: ['我跑哪一队', 'My team'], teamAny: ['都行', 'Either'], teamRed: ['红队', 'Red'], teamBlue: ['蓝队', 'Blue'], setTab1: ['怎么跑', 'Race'], setTab2: ['房间和我', 'Room and me'],
    /* talking */
    tkHint: ['说点什么', 'Say something'], tkSend: ['发送', 'Send'], tkNone: ['还没人说话，先打个招呼吧', 'Nothing here yet. Say hello'], tkFast: ['说得太快了，歇一下', 'Slow down a little'],
    q0: ['来了', 'Here'], q1: ['等我一下', 'One sec'], q2: ['好了', 'Ready'], q3: ['开始吧', 'Let’s go'], q4: ['再来一局', 'One more'], q5: ['换张图', 'Another map'], q6: ['哈哈哈', 'Haha'], q7: ['厉害', 'Nice'], q8: ['好险', 'So close'], q9: ['别追我', 'Stop chasing me'], q10: ['让让我', 'Go easy on me'], q11: ['这局我要赢', 'This one is mine'], q12: ['谁扔的泥巴', 'Who threw that mud'], q13: ['我先走了', 'Got to go'],
    /* what happened in the room. {0} = who */
    sy_came: ['{0} 进来了', '{0} is here'], sy_back: ['{0} 回来了', '{0} is back'], sy_left: ['{0} 走了', '{0} has left'], sy_out: ['{0} 被请出去了', '{0} was removed'], sy_host: ['现在 {0} 是房主', '{0} is the host now'], sy_go: ['{0} 点了开始', '{0} pressed start'], sy_wait: ['{0} 说先等一下', '{0} says hold on'], sy_stop: ['{0} 结束了这局', '{0} ended the race'],
    sy_track: ['{0} 选了 {1}', '{0} picked {1}'], sy_view: ['{0} 换成了{1}', '{0} switched to {1}'], sy_level: ['{0} 把电脑选手改成“{1}”', '{0} set the computer runners to {1}'], sy_speed: ['{0} 把速度改成“{1}”', '{0} set the speed to {1}'], sy_rule: ['{0} 选了“{1}”', '{0} picked {1}'], sy_sw1: ['{0} 打开了“{1}”', '{0} switched on {1}'], sy_sw0: ['{0} 关掉了“{1}”', '{0} switched off {1}'], sy_fill: ['{0} 把电脑选手改成最多 {1} 个', '{0} set the computer runners to {1} at most'], sy_next: ['{0} 把下一张图改成“{1}”', '{0} set the next map to {1}'], sy_free1: ['{0} 开放了全部动物和技能', '{0} opened all animals and skills'], sy_free0: ['{0} 改成只用自己解锁的动物和技能', '{0} set animals and skills to unlocked ones only'], sy_open1: ['{0} 让大家都能改设置', '{0} lets everybody change the settings'], sy_open0: ['{0} 改成只有房主能改设置', '{0} set the settings to host only'], sy_drawn: ['抽到了 {0} 想跑的 {1}', 'Drawn: {1}, wished for by {0}'],
    sy_tower: ['{0} 爬上来了，叠了 {1} 层', '{0} climbed up. The pile is {1} high'], sy_dance: ['{1} 只一起跳起来了', 'All {1} are dancing together'], sy_rps: ['{0} 出{1}，{2} 出{3}，{4}', '{0}: {1}, {2}: {3}. {4}'], rps0: ['石头', 'rock'], rps1: ['剪刀', 'scissors'], rps2: ['布', 'paper'], rpsWin: ['{0} 赢了', '{0} wins'], rpsTie: ['平手', 'A draw'], sy_ball: ['大家连着传了 {1} 次球', 'The ball was passed {1} times in a row'], sy_ballR: ['大家连着传了 {1} 次球，这个房间的新纪录', 'The ball was passed {1} times in a row, a new record for this room'],
    /* what one can do */
    acWith: ['和 {0} 一起', 'With {0}'], acMe: ['我自己', 'On my own'], acNo: ['朋友进来以后，还能贴贴、击掌、叠罗汉、传球', 'With friends here you can cuddle, high five, pile up and pass a ball'],
    ac_wave: ['招手', 'Wave'], ac_roll: ['翻跟头', 'Somersault'], ac_spin: ['转圈', 'Spin'], ac_hop: ['蹦一蹦', 'Hop'], ac_call: ['叫一声', 'Call'], ac_sit: ['坐下', 'Sit'], ac_sleep: ['睡一会', 'Nap'], ac_dance: ['跳舞', 'Dance'], ac_up: ['起来', 'Get up'], ac_off: ['跳下来', 'Hop off'],
    ac_hug: ['贴贴', 'Cuddle'], ac_five: ['击掌', 'High five'], ac_feed: ['喂零食', 'Treat'], ac_mud: ['扔泥巴', 'Mud'], ac_bump: ['撞一下', 'Bump'], ac_ride: ['叠上去', 'Climb on'], ac_rps: ['猜拳', 'Rock paper'], ac_ball: ['传球', 'Pass a ball'],
    acKick: ['请出房间', 'Remove'], acKick2: ['再点一次就请出去', 'Tap again to remove'], acTap: ['点！', 'Tap!'], acBallTip: ['球落到你头上时点一下屏幕', 'Tap when the ball reaches you'], acBallN: ['连着 {0} 次', '{0} in a row'], acTower: ['叠了 {0} 层', '{0} high'], acAll: ['全员到齐', 'Everybody is in'],
    /* the way back, errors, leaving a race */
    rjRoom: ['房间 {0}', 'Room {0}'], rjGo: ['重新加入', 'Rejoin'], rjWith: ['和 {0}', 'With {0}'], rjAlone: ['分数和设置都还在', 'Points and settings are kept'], rjNo: ['不回去了', 'Dismiss'], rjOr: ['或者开个新的', 'Or open a new one'],
    alone1: ['房主断开了。先把这场跑完，再回房间', 'The host is gone. Finish this race, then go back to the room'], stopped: ['房主结束了这局', 'The host ended the race'], quit1: ['{0}不跑了，在房间里等', '{0} stopped and waits in the room'], backN: ['{0}回来了', '{0} is back'], twice: ['你在另一个页面进了这个房间', 'You have joined this room on another page'], out: ['房主把你请出了房间', 'The host removed you from the room'],
    pmStop: ['结束这局，大家回房间', 'End the race for everybody'], pmQuit: ['不跑了，回房间等大家', 'Stop and wait in the room'],
  });
})();
