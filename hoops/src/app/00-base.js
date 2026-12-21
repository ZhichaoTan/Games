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
      round: function (n) { return '第 ' + n + ' 局'; }, lvl: function (n, k) { return '第 ' + n + ' 关 · ' + k; },
      shots: function (n) { return '投了 ' + n + ' 次'; },
      wins: function (n) { return n + ' 赢了！'; }, youWin: '你赢了！', youLose: '电脑赢了', nextIn: '点一下继续', firstTo: function (n) { return '先拿 ' + n + ' 座奖杯的人赢'; },
      again: '再来一局', change: '换角色', home: '回到主页', resume: '继续', restart: '重新开始这局', pause: '暂停', skip: '跳过这关',
      sound: '声音', music: '音乐', on: '开', off: '关',
      goals: '进球', swishes: '空心球', shotsT: '投篮',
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
      asked: '已经告诉房主', redone: '重开了这一关', skipped: '换了一关', copied: '邀请已复制，发给朋友吧', invite: function (c, u) { return '来玩弹弹投篮！房间码 ' + c + '，点链接直接进：' + u; }
    },
    en: {
      title: 'Boing Hoops', sub: 'One-button basketball', all: 'All games', lang: '中文',
      heroS: 'A one-button basketball duel. Tap to lock the angle, hold to power up, let go to shoot. First basket takes the trophy.', yourBlob: 'Your blob',
      duo: 'Two players', duoS: 'One device, one button each',
      bot: 'Vs computer', botS: 'Race the bot to the first basket',
      online: 'Online', onlineS: 'Open a room, play on two phones',
      solo: 'Solo levels', soloS: LV.LEVELS.length + ' courts, three stars each',
      blitz: '60-second rush', blitzS: 'Every basket moves you on', tagNew: 'New',
      keysDesk: 'Left player <kbd>W</kbd> or <kbd>Space</kbd>, right player <kbd>↑</kbd> or <kbd>Enter</kbd>. Shoot again any time: your last ball vanishes.',
      keysTouch: 'Sideways, the left half of the screen is the left player’s and the right half the right player’s. Shoot again any time: your last ball vanishes.',
      pickDuo: 'Pick your blobs', pickBot: 'Get ready', you: 'You', cpu: 'CPU',
      p1keys: 'W or Space', p2keys: '↑ or Enter', p1touch: 'Tap the left half', p2touch: 'Tap the right half', botHint: 'The computer picks a blob at random',
      cupsTo: 'Trophies to win', level: 'Computer', lv: ['Easy', 'Normal', 'Hard'], start: 'Play',
      ready: 'Ready', go: 'Shoot!', score: 'SCORE!', swish: 'SWISH!', bank: 'BANK SHOT!', boing: 'BOING!', combo: 'TRICK SHOT!', far: 'DOWNTOWN!', buzzer: 'BUZZER BEATER!',
      close: 'So close!', popW: 'Pop!', matchPt: 'MATCH POINT!', streak: function (n) { return n + ' in a row!'; }, onFire: 'On fire!',
      round: function (n) { return 'Round ' + n; }, lvl: function (n, k) { return 'Level ' + n + ' · ' + k; },
      shots: function (n) { return n + (n === 1 ? ' shot' : ' shots'); },
      wins: function (n) { return n + ' wins!'; }, youWin: 'You win!', youLose: 'The computer wins', nextIn: 'Tap to go on', firstTo: function (n) { return 'First to ' + n + ' trophies wins'; },
      again: 'Play again', change: 'Change blobs', home: 'Main menu', resume: 'Resume', restart: 'Restart this match', pause: 'Paused', skip: 'Skip this level',
      sound: 'Sound', music: 'Music', on: 'On', off: 'Off',
      goals: 'Baskets', swishes: 'Swishes', shotsT: 'Shots',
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
      asked: 'Sent to the host', redone: 'Level restarted', skipped: 'Level changed', copied: 'Invite copied: send it to a friend', invite: function (c, u) { return 'Play Boing Hoops with me! Room ' + c + ': ' + u; }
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
