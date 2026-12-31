  // Boing Hoops: the game. The files in src/app are joined in name order inside one function (see build.py).
  var P = window.BHP, LV = window.BHL, A = window.BHA, S = window.BHS;
  var W = P.W, H = P.H, DT = P.DT, D2R = Math.PI / 180, TAU = Math.PI * 2;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var SWEEP = 1.7;  // seconds for the aim needle to go there and back (set from the difficulty)
  var DIFF = [ // easy, normal, hard: a wider hoop, a slower needle and a longer aiming line make it easier (cut: the line stops this far from a hoop)
    { rim: 1.2, sweep: 2.3, dots: 0.55, cut: 110 },
    { rim: 1, sweep: 1.75, dots: 0.36, cut: 160 },
    { rim: 1, sweep: 1.35, dots: 0.2, cut: 200 }
  ];
  var BLOB_S = 0.88;  // the players are drawn a little smaller than the art's own size
  var CHARGE = 1.0;   // seconds for the power to fill (then it falls again)
  var BLITZ_T = 60;   // seconds in the 60-second rush
  var EMO = ['happy', 'surprised', 'proud', 'dizzy', 'sad', 'worried']; // the faces that go with the six emotes
  var DEBUG = /[?&]debug/.test(location.search);
  // the extra switches of a match (23-extras.js), the ones the button 'recommended' turns on, and which courts a match may use
  var EX = ['stun', 'jump', 'items', 'multi', 'event', 'gold', 'flap', 'steal', 'grow', 'help', 'rules'], EX_BEST = ['stun', 'jump', 'items', 'event', 'gold', 'rules'];
  var SETS = ['all', 'new', 'old'];
  var TAP = 0.14;     // a press shorter than this (seconds) is a tap

  // ---------- words ----------
  var TXT = {
    zh: {
      title: '弹弹投篮', sub: '一键投篮对战', all: '全部游戏', lang: 'EN',
      heroS: '一个键就能玩的篮球对战。按一下定方向，按住蓄力，松开投篮。先进球的人拿奖杯。', yourBlob: '你的角色',
      duo: '双人对战', duoS: '同一台设备，一人一个键',
      bot: '人机对战', botS: '和电脑比谁先进球',
      online: '联机对战', onlineS: '开个房间，两台手机一起玩',
      solo: '单人闯关', soloS: LV.LEVELS.length + ' 关，每关拿三颗星',
      blitz: '60 秒挑战', blitzS: '投进就换场地，越多越好', tagNew: '新玩法',
      keysDesk: '左边玩家按 <kbd>W</kbd> 或 <kbd>空格</kbd>，右边玩家按 <kbd>↑</kbd> 或 <kbd>回车</kbd>。随时能再投，上一个球会消失。',
      keysTouch: '横屏时，左半边屏幕归左边玩家，右半边归右边玩家。随时能再投，上一个球会消失。',
      pickDuo: '选择角色', pickBot: '准备对战', you: '你', cpu: '电脑',
      p1keys: '按 W 或空格', p2keys: '按 ↑ 或回车', p1touch: '点屏幕左半边', p2touch: '点屏幕右半边', botHint: '电脑会随机选一个角色',
      cupsTo: '赢几座奖杯', level: '电脑强度', lv: ['简单', '普通', '困难'], start: '开始',
      ready: '准备', go: '投！', score: '进球！', swish: '空心！', bank: '打板！', boing: '弹进去了！', combo: '花式进球！', far: '超远！', buzzer: '压哨球！',
      close: '差一点！', popW: '啪！', matchPt: '赛点！', streak: function (n) { return n + ' 连胜！'; }, onFire: '手感火热！',
      round: function (n) { return '第 ' + n + ' 局'; }, lvl: function (n, k) { return '第 ' + n + ' 关' + (k ? ' · ' + k : ''); },
      shots: function (n) { return '投了 ' + n + ' 次'; },
      wins: function (n) { return n + ' 赢了！'; }, youWin: '你赢了！', youLose: '电脑赢了', nextIn: '点一下继续', firstTo: function (n) { return '先拿 ' + n + ' 座奖杯的人赢'; },
      again: '再来一局', change: '换角色', home: '回到主页', resume: '继续', restart: '重新开始这局', pause: '暂停', skip: '跳过这关',
      sound: '声音', music: '音乐', on: '开', off: '关', fbT: '反馈',
      goals: '进球', swishes: '空心球', shotsT: '投篮', kos: '打晕对方',
      clear: '过关！', nextLv: '下一关', retry: '再玩一次', levels: '选关', starsT: '星星', stars: function (a, b) { return '星星 ' + a + ' / ' + b; },
      star3: '一投就进，三颗星', star2: '三投以内，两颗星', star1: '进了就有一颗星',
      secNew: '新机关', secNewS: '水池、尖刺、炮台、弹板、倒挂篮筐……不用打完上面的关，直接从这里开始', tagNew2: '新',
      diff: '篮筐难度', redo: '重开这关', skipT: '换一关', p1: '左', p2: '右', locked: '先过前一关', rotate: '把手机横过来更好玩', holdHint: '按住蓄力，松开投篮',
      blitzRules: '60 秒内投进越多越好。每进一球换一个场地。两投以内进球能连击，分数翻倍。空心球加 2 秒。',
      best: function (n) { return '最高 ' + n + ' 分'; }, noBest: '还没有纪录', timeUp: '时间到！', newBest: '新纪录！', scoreT: '得分', bestT: '最高分',
      comboT: function (n) { return '连击 ×' + n; }, plusT: function (n) { return '+' + n + ' 秒'; }, minusT: function (n) { return '-' + n + ' 秒'; }, skipCost: '换场地扣 3 秒', baskets: '进球数', comboMax: '最高连击', blitzEnd: '挑战结束', vsT: '对比',
      emo: ['好球！', '哇！', '看我的！', '晕了…', '呜呜…', '好紧张'], emoT: '发表情',
      leave: '离开房间', player: '玩家', yourName: '你的名字', namePh: '最多 10 个字', openRoom: '开房间', joinRoom: '加入', codePh: '房间码', orJoin: '或者输入朋友的房间码',
      seatOpen: '空位', seatWait: '等朋友加入', hostTag: '房主', guestTag: '客人', offline: '掉线了', waitHost: '等房主开始', roomCodeT: '房间码', copy: '复制邀请', share: '分享',
      opening: '正在开房间…', roomHint: '把房间码发给朋友，等对方进来再开始', netBad: '网络不太好，正在重连…', ping: function (n) { return '延迟 ' + n + 'ms'; }, relay: '中转', dropped: '对方掉线了', joined: function (n) { return n + ' 进来了'; }, left: '对方离开了房间',
      connecting: function (c) { return '正在连接房间 ' + c + '…'; }, notFound: function (c) { return '找不到房间 ' + c + '，请核对房间码'; }, hostGone: '房主暂时连不上，正在重试…', full: '房间已满', ended: '房主关闭了房间', badCode: '房间码是 4 位字母或数字',
      asked: '已经告诉房主', redone: '重开了这一关', skipped: '换了一关', copied: '邀请已复制，发给朋友吧', invite: function (c, u) { return '来玩弹弹投篮！房间码 ' + c + '，点链接直接进：' + u; },
      // the later chapters and the extra switches
      wakeT: '连点！', tapJump: '轻点一下会跳，按住是投篮', tapFlap: '球在飞的时候点一下，球会再往上弹', tapBoth: '轻点会跳。球在飞的时候点一下，球会再往上弹',
      tagEx: '特殊玩法', star1r: '过关就有一颗星', chN: function (n) { return n + ' 关'; }, chOpen: '全部开着，想玩哪关点哪关', chLock: '过一关，开下一关', goOnL: function (n, k) { return '继续 · 第 ' + n + ' 关 ' + k; }, exNow: '现在开着',
      goOn: '继续', chT: '章节', chDone: function (a, b) { return a + ' / ' + b; }, star3p: function (n) { return n + ' 投以内，三颗星'; }, star2p: function (n) { return n + ' 投以内，两颗星'; }, starGold: '投进金篮筐，三颗星',
      setT: '场地', setN: ['全部', '新场地', '经典'],
      exT: '特殊玩法', exOff: '全部关闭，就是普通玩法', exOn: function (n) { return '已打开 ' + n + ' 种'; }, exSub: '想要哪个就点哪个。全部关掉，就是普通玩法。', exSets: ['普通', '推荐', '全开', '随机'], exDone: '好了', exNone: '普通玩法',
      exN: { stun: '打晕', jump: '跳跃', items: '道具', multi: '多球', event: '突发事件', gold: '金球', flap: '空中拍球', steal: '抢球', grow: '越拖越大', help: '帮落后的人', rules: '花样赢法' },
      exD: {
        stun: '球砸中对方的头，对方会晕 2 到 3.5 秒。连点按键能醒得快一点。', jump: '轻点一下会跳。可以躲球，也可以把球顶回去，顶到的球归你。',
        items: '场上会飘出泡泡，球穿过去就拿到道具，一共 10 种。', multi: '再投一次，上一个球不会消失。每人最多 3 个球一起飞。',
        event: '每过一会儿场地就变一下：大风、低重力、停电、下球雨……', gold: '会有一个金球飞过。打中它，这一局直接赢。',
        flap: '球在飞的时候点一下，它会再往上弹一次。', steal: '两个球在空中相撞，快的把慢的抢过来。',
        grow: '很久没人进球，篮筐就越来越大。', help: '落后两座奖杯的人，指针慢一点，瞄准线长一点。', rules: '多出 12 个场地，不只是投篮：打怪兽、戳气球、推大球……'
      },
      itemN: { triple: '三连发！', mini: '小球 ×2', home: '追踪球！', bomb: '炸弹球！', shield: '护盾！', freeze: '冰冻！', spin: '乱转！', wall: '果冻墙！', big: '大球！', scope: '瞄准镜 ×3' },
      hexN: { freeze: '冻住了！', spin: '指针乱转！', wall: '被挡住了！', big: '球变大了！' },
      evN: { moon: '低重力', heavy: '重力变大', wind: '大风', bighoop: '篮筐变大', tinyhoop: '篮筐变小', roam: '篮筐乱跑', rain: '下球雨', dark: '停电', fast: '指针加速' },
      stunT: '打晕了！', blockT: '挡住了！', headT: '头球！', stealT: '抢到了！', goldInT: '金球来了！', goldWin: '打中金球！', goldenT: '金篮筐！', slipT: '滑下去了！', openNow: '打开了！', hitT: '打中！', bossDown: '打跑了！',
      otherHoop: '换另一个篮筐', oneMore: '还差一个！', kingNow: '占住了！', potatoBack: '要推到对面才行', bigBack: '推反了，再来', wrongHoop: '投错篮筐了',
      ruleWin: { both: '两个都进了！', paint: '地盘到手！', boss: '怪兽打跑了！', pop: '气球全破了！', big: '推过去了！', potato: '炸了！', king: '守住了！', dodge: '打中啦！', stars: '星星够了！' },
      ruleTip: {
        both: ['两个篮筐都要投进，先做到的人赢', '两个篮筐都要投进'], lamps: ['打亮所有的灯，篮筐才会打开。然后谁先进球谁赢', '打亮所有的灯，篮筐才会打开'],
        paint: ['球碰到的板会变成你的颜色。先占 4 块的人赢', '球碰到哪块板，哪块就变色。占到 4 块就过关'], boss: ['用球打怪兽。打跑它的时候，打中次数多的人赢', '用球把怪兽打跑'],
        pop: ['先戳破对方 3 个气球的人赢', '戳破对面的 3 个气球'], big: ['用球撞大球，把它推到对方那边就赢', '用球撞大球，把它推到对面'],
        potato: ['15 秒后爆炸。爆炸时大球在谁那边，谁就输', '15 秒后爆炸，在那之前把大球推到对面'], king: ['最后进球的人占着篮筐。一共占满 12 秒就赢', '进一球能占住篮筐 5 秒。一共占满 12 秒就过关'],
        dodge: ['先打中对方 3 次的人赢', '打中对面的假人 3 次'], stars: ['先用球接到 3 颗星星的人赢', '用球接到 3 颗星星']
      }
    },
    en: {
      title: 'Boing Hoops', sub: 'One-button basketball', all: 'All games', lang: '中文',
      heroS: 'A one-button basketball duel. Tap to lock the angle, hold to power up, let go to shoot. First basket takes the trophy.', yourBlob: 'Your blob',
      duo: 'Two players', duoS: 'One device, one button each',
      bot: 'Vs computer', botS: 'Who scores first?',
      online: 'Online', onlineS: 'Open a room, play on two phones',
      solo: 'Solo levels', soloS: LV.LEVELS.length + ' courts, 3 stars each',
      blitz: '60-second rush', blitzS: 'Every basket moves you on', tagNew: 'New',
      keysDesk: 'Left player <kbd>W</kbd> or <kbd>Space</kbd>, right player <kbd>↑</kbd> or <kbd>Enter</kbd>. Shoot again any time: your last ball vanishes.',
      keysTouch: 'Sideways, the left half of the screen is the left player’s and the right half the right player’s. Shoot again any time: your last ball vanishes.',
      pickDuo: 'Pick your blobs', pickBot: 'Get ready', you: 'You', cpu: 'CPU',
      p1keys: 'W or Space', p2keys: '↑ or Enter', p1touch: 'Tap the left half', p2touch: 'Tap the right half', botHint: 'The computer picks a blob at random',
      cupsTo: 'Trophies to win', level: 'Computer', lv: ['Easy', 'Normal', 'Hard'], start: 'Play',
      ready: 'Ready', go: 'Shoot!', score: 'SCORE!', swish: 'SWISH!', bank: 'BANK SHOT!', boing: 'BOING!', combo: 'TRICK SHOT!', far: 'DOWNTOWN!', buzzer: 'BUZZER BEATER!',
      close: 'So close!', popW: 'Pop!', matchPt: 'MATCH POINT!', streak: function (n) { return n + ' in a row!'; }, onFire: 'On fire!',
      round: function (n) { return 'Round ' + n; }, lvl: function (n, k) { return 'Level ' + n + (k ? ' · ' + k : ''); },
      shots: function (n) { return n + (n === 1 ? ' shot' : ' shots'); },
      wins: function (n) { return n + ' wins!'; }, youWin: 'You win!', youLose: 'The computer wins', nextIn: 'Tap to go on', firstTo: function (n) { return 'First to ' + n + ' trophies wins'; },
      again: 'Play again', change: 'Change blobs', home: 'Main menu', resume: 'Resume', restart: 'Restart this match', pause: 'Paused', skip: 'Skip this level',
      sound: 'Sound', music: 'Music', on: 'On', off: 'Off', fbT: 'Feedback',
      goals: 'Baskets', swishes: 'Swishes', shotsT: 'Shots', kos: 'Knock-outs',
      clear: 'Cleared!', nextLv: 'Next level', retry: 'Try again', levels: 'Levels', starsT: 'Stars', stars: function (a, b) { return 'Stars ' + a + ' / ' + b; },
      star3: 'First shot in: three stars', star2: 'In three shots: two stars', star1: 'Any basket: one star',
      secNew: 'New gadgets', secNewS: 'Water, spikes, cannons, flippers, an upside-down hoop… start here any time, no need to finish the levels above', tagNew2: 'New',
      diff: 'Hoop size', redo: 'Replay this level', skipT: 'Next level', p1: 'L', p2: 'R', locked: 'Clear the level before', rotate: 'Turn your phone sideways for more room', holdHint: 'Hold to power up, let go to shoot',
      blitzRules: 'Sink as many as you can in 60 seconds. Every basket moves you to a new court. Score within two throws to build a combo that multiplies your points. A swish adds 2 seconds.',
      best: function (n) { return 'Best ' + n; }, noBest: 'No record yet', timeUp: 'TIME!', newBest: 'New record!', scoreT: 'Score', bestT: 'Best',
      comboT: function (n) { return 'Combo ×' + n; }, plusT: function (n) { return '+' + n + 's'; }, minusT: function (n) { return '-' + n + 's'; }, skipCost: 'Skipping costs 3 s', baskets: 'Baskets', comboMax: 'Best combo', blitzEnd: 'Time’s up', vsT: 'Head to head',
      emo: ['Nice!', 'Whoa!', 'Watch this!', 'Dizzy…', 'Aww…', 'So tense!'], emoT: 'Emotes',
      leave: 'Leave room', player: 'Player', yourName: 'Your name', namePh: 'Up to 10 letters', openRoom: 'Open a room', joinRoom: 'Join', codePh: 'Room code', orJoin: 'or type a friend’s room code',
      seatOpen: 'Empty seat', seatWait: 'Waiting for a friend', hostTag: 'Host', guestTag: 'Guest', offline: 'offline', waitHost: 'Waiting for the host to start', roomCodeT: 'Room code', copy: 'Copy invite', share: 'Share',
      opening: 'Opening the room…', roomHint: 'Send the code to a friend and start once they are in', netBad: 'Connection trouble, retrying…', ping: function (n) { return 'Ping ' + n + 'ms'; }, relay: 'relayed', dropped: 'Your friend dropped out', joined: function (n) { return n + ' joined'; }, left: 'Your friend left the room',
      connecting: function (c) { return 'Connecting to room ' + c + '…'; }, notFound: function (c) { return 'No room ' + c + ' found. Check the code'; }, hostGone: 'The host is unreachable, retrying…', full: 'That room is full', ended: 'The host closed the room', badCode: 'A room code is 4 letters or digits',
      asked: 'Sent to the host', redone: 'Level restarted', skipped: 'Level changed', copied: 'Invite copied: send it to a friend', invite: function (c, u) { return 'Play Boing Hoops with me! Room ' + c + ': ' + u; },
      wakeT: 'Tap, tap!', tapJump: 'Tap to jump, hold to throw', tapFlap: 'Tap while your ball flies: it bounces up once more', tapBoth: 'Tap to jump. Tap while your ball flies: it bounces up',
      tagEx: 'Extras', star1r: 'Cleared: one star', chN: function (n) { return n + ' courts'; }, chOpen: 'All open: play any you like', chLock: 'Clear one to open the next', goOnL: function (n, k) { return 'Go on · Level ' + n + ', ' + k; }, exNow: 'Switched on',
      goOn: 'Go on', chT: 'Chapters', chDone: function (a, b) { return a + ' / ' + b; }, star3p: function (n) { return 'In ' + n + (n === 1 ? ' shot' : ' shots') + ': three stars'; }, star2p: function (n) { return 'In ' + n + ' shots: two stars'; }, starGold: 'The golden hoop: three stars',
      setT: 'Courts', setN: ['All', 'New', 'Classic'],
      exT: 'Extras', exOff: 'All off: the plain game', exOn: function (n) { return n + (n === 1 ? ' extra on' : ' extras on'); }, exSub: 'Tap the ones you want. All off is the plain game.', exSets: ['Plain', 'Our pick', 'All on', 'Surprise me'], exDone: 'Done', exNone: 'Plain game',
      exN: { stun: 'Knock-out', jump: 'Jump', items: 'Items', multi: 'Many balls', event: 'Surprises', gold: 'Golden ball', flap: 'Air bounce', steal: 'Steal', grow: 'Growing hoop', help: 'Catch-up', rules: 'Other ways to win' },
      exD: {
        stun: 'A ball on the head knocks a player out for 2 to 3.5 seconds. Tapping wakes you sooner.', jump: 'A quick tap jumps. Dodge a ball, or head it back: then it is yours.',
        items: 'Bubbles float by. Throw a ball through one to get what is in it. Ten kinds.', multi: 'Your last ball stays when you throw again. Up to three of yours at once.',
        event: 'Every now and then the court changes: wind, low gravity, lights out, a rain of balls…', gold: 'A golden ball flies by. Hit it and the round is yours.',
        flap: 'Tap while your ball flies: it bounces up once more.', steal: 'When two balls meet in the air, the faster one takes the other.',
        grow: 'If nobody scores for a while, the hoop gets bigger and bigger.', help: 'Two trophies behind? A slower needle and a longer aiming line.', rules: 'Twelve more courts that are not about baskets alone: beat a monster, pop balloons, push a giant ball…'
      },
      itemN: { triple: 'Triple shot!', mini: 'Small ball ×2', home: 'Homing ball!', bomb: 'Bomb ball!', shield: 'Shield!', freeze: 'Freeze!', spin: 'Spin!', wall: 'Jelly wall!', big: 'Big ball!', scope: 'Scope ×3' },
      hexN: { freeze: 'Frozen!', spin: 'Mad needle!', wall: 'Blocked in!', big: 'Big ball!' },
      evN: { moon: 'LOW GRAVITY', heavy: 'HEAVY GRAVITY', wind: 'WIND', bighoop: 'GIANT HOOP', tinyhoop: 'TINY HOOP', roam: 'RUNAWAY HOOP', rain: 'BALL RAIN', dark: 'LIGHTS OUT', fast: 'FAST NEEDLE' },
      stunT: 'KNOCKED OUT!', blockT: 'Blocked!', headT: 'Header!', stealT: 'Stolen!', goldInT: 'GOLDEN BALL!', goldWin: 'GOLDEN HIT!', goldenT: 'GOLDEN HOOP!', slipT: 'Whoops!', openNow: 'OPEN!', hitT: 'Hit!', bossDown: 'Beaten!',
      otherHoop: 'Now the other hoop', oneMore: 'One more!', kingNow: 'It’s yours!', potatoBack: 'It has to be on the far side', bigBack: 'Wrong way, once more', wrongHoop: 'Not your hoop!',
      ruleWin: { both: 'BOTH IN!', paint: 'ALL YOURS!', boss: 'MONSTER BEATEN!', pop: 'ALL POPPED!', big: 'PUSHED OVER!', potato: 'BOOM!', king: 'HOOP HELD!', dodge: 'GOT YOU!', stars: 'STARS CAUGHT!' },
      ruleTip: {
        both: ['First to score in both hoops wins', 'Score in both hoops'], lamps: ['Light every lamp to open the hoop. Then the first basket wins', 'Light every lamp to open the hoop'],
        paint: ['A pad takes the colour of whoever hits it. First to own 4 wins', 'A pad takes your colour when you hit it. Own 4 of them'], boss: ['Hit the monster. When it is beaten, whoever hit it more often wins', 'Hit the monster until it is beaten'],
        pop: ['First to pop the other player’s 3 balloons wins', 'Pop the 3 balloons on the far side'], big: ['Knock the giant ball over to the other player’s side to win', 'Knock the giant ball over to the far side'],
        potato: ['It blows up after 15 seconds. Whoever has it on their side loses', 'It blows up after 15 seconds. Get it to the far side before that'], king: ['The last one to score holds the hoop. Hold it for 12 seconds in all to win', 'A basket holds the hoop for 5 seconds. Hold it for 12 in all'],
        dodge: ['First to hit the other player 3 times wins', 'Hit the dummy 3 times'], stars: ['First to catch 3 stars with a ball wins', 'Catch 3 stars with your ball']
      }
    }
  };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var lang = store.get('mh_lang', null) || ((navigator.language || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en');
  var t = function (k) { return TXT[lang][k]; };
  var touchDev = matchMedia('(pointer:coarse)').matches;
  var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  var fontCache = {}; // the canvas fonts follow the CSS variables --title and --head (they differ by language)
  function fontOf(kind) { var k = lang + kind; return fontCache[k] || (fontCache[k] = getComputedStyle(document.documentElement).getPropertyValue(kind === 'title' ? '--title' : '--head').trim() || 'sans-serif'); }
