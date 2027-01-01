/* The feedback window, one file for the home page and every game.
   A little envelope looks over the edge of a card, you pick one of four faces or write a line, and the note is mailed to
   the maker. No account and no new page. poker/src/feedback.js is the small part that every page carries; it fetches this
   file when it is needed, so the words, the colours and the key below can change without building any page again.

   Where the notes go: Web3Forms (https://web3forms.com) turns a form into an e-mail. KEY is its access key. The key is made
   to be public: it stands for one mailbox and never shows the address. Without a key the window still works, its button
   then copies the note, ready to paste into a chat.
   A note that could not be sent is kept on the phone and sent on a later visit (mh_fb_q); it can always be copied as well.

   FB.mail(fields) sends a letter that a game has written itself, in the same way (tails: asking for the Galaxy coat).

   A new game needs: a line in GAMES here, a data-fb button in its lobby and its menu, and FB.at in its own code.
   Check: node feedback/dev/check.js */
(function () {
  'use strict';
  const FB = window.FB = window.FB || { game: 'hub', errs: [] };
  if (FB.show) return;

  const KEY = 'a22d56fc-9f33-4b76-9fa5-0eebce5e1690';
  const POST = 'https://api.web3forms.com/submit';
  const DAY_MAX = 20, KEEP_MAX = 10, KEEP_DAYS = 30, TEXT_MAX = 1000;

  // ----- the games: names, colours, and what people most likely want to say about each one -----
  // a, b: the card, top and bottom. ink, dim: words on it. ac: its accent. btn: the main button from top to bottom, on: words on the button.
  // pen: the accent on the letter paper, the stamp and the envelope's lining. light: a pale card.
  const GAMES = {
    hub: { zh: '', en: '', a: '#1a222c', b: '#0d1218', ink: '#efe8da', dim: '#a3adb7', ac: '#e2bd76', btn: ['#f6dfae', '#d8b061', '#b0843a'], on: '#22180a', pen: '#8c6524',
      tag: { idea: [['想要新游戏', 'A new game']], bug: [['游戏打不开', 'A game won’t open']], hard: [['找不到想玩的', 'Hard to find a game']] } },
    poker: { zh: '德州扑克', en: 'Midnight Hold’em', a: '#1c2530', b: '#10151b', ink: '#efe8da', dim: '#a0abb5', ac: '#dfb970', btn: ['#f9e7b9', '#ddb56b', '#b88a3c'], on: '#22180a', pen: '#8a6220',
      tag: { love: [['牌桌好看', 'Lovely table']], idea: [['锦标赛', 'Tournaments']], bug: [['筹码不对', 'Chips look wrong']], hard: [['等太久', 'Too much waiting'], ['电脑太强', 'Bots too strong']] } },
    mahjong: { zh: '四川麻将', en: 'Sichuan Mahjong', a: '#17432f', b: '#0a2219', ink: '#f3eedf', dim: '#a9b6a6', ac: '#e8c67b', btn: ['#f7dfa2', '#e6bd6a', '#c99b48'], on: '#2b1d07', pen: '#1f6b4a',
      tag: { love: [['四川话播报', 'The callouts']], idea: [['新规则', 'New rules']], bug: [['算番不对', 'Wrong score']], hard: [['牌太小', 'Tiles too small'], ['电脑太强', 'Bots too strong']] } },
    xiangqi: { zh: '中国象棋', en: 'Xiangqi', a: '#391a1f', b: '#1c0b0f', ink: '#f5ecdd', dim: '#bda894', ac: '#e8c67b', btn: ['#f3d896', '#dfb968', '#c99b48'], on: '#2b1d07', pen: '#a3382f',
      tag: { love: [['棋盘好看', 'Lovely board']], idea: [['残局练习', 'Endgame puzzles']], bug: [['走不了棋', 'Can’t move a piece']], hard: [['电脑太强', 'Computer too strong'], ['电脑太弱', 'Computer too weak']] } },
    cipher: { zh: '数字密码', en: 'Cipher', a: '#402b19', b: '#1e130b', ink: '#f7eedd', dim: '#bba790', ac: '#e8c27a', btn: ['#f8e0a3', '#d0a24e', '#b98a38'], on: '#2b1d07', pen: '#8a5a1c',
      tag: { love: [['推理过瘾', 'Fun to work out']], idea: [['新规则', 'New rules']], bug: [['猜不了牌', 'Can’t guess a tile']], hard: [['电脑太强', 'Bots too strong']] } },
    moontide: { zh: '沉岛逃生', en: 'Moontide', a: '#14405a', b: '#071d29', ink: '#eef6f3', dim: '#9fb8bb', ac: '#ffd76a', btn: ['#ffe7a6', '#f0c464', '#d9a94a'], on: '#2a1e05', pen: '#0f7a72',
      tag: { love: [['坑朋友很好玩', 'Sinking friends']], idea: [['新动物', 'New animals']], bug: [['走不动了', 'Can’t move']], hard: [['电脑太强', 'Bots too strong']] } },
    shiba: { zh: '快乐柴柴', en: 'Shiba Stack', a: '#3a2545', b: '#190d23', ink: '#fbf3ea', dim: '#b9aac2', ac: '#ffd76a', btn: ['#ffe7a6', '#f0c464', '#d9a94a'], on: '#2a1e05', pen: '#b4437a',
      tag: { love: [['柴柴可爱', 'Cute shibas']], idea: [['新模式', 'New modes']], bug: [['按键没反应', 'Buttons don’t work']], hard: [['落得太快', 'Falls too fast'], ['电脑太强', 'Bots too strong']] } },
    match: { zh: '萌宠消消乐', en: 'Puffy Pals', a: '#fffdf7', b: '#ffeedd', ink: '#4a3328', dim: '#7d6354', ac: '#d6407a', btn: ['#ffdf75', '#ff9a52', '#e2742f'], on: '#4a2008', pen: '#d13f74', light: 1,
      dark: { a: '#2a2e66', b: '#12142f', ink: '#fbf4ea', dim: '#aaa4c8', ac: '#ffd76a', btn: ['#ffe7a6', '#f0c464', '#d9a94a'], on: '#2a1e05', pen: '#a8472f', light: 0 },
      tag: { love: [['小动物可爱', 'Cute animals']], idea: [['新道具', 'New boosters']], bug: [['消不掉', 'A match won’t clear']], hard: [['步数太少', 'Too few moves'], ['某一关太难', 'One level is too hard']] } },
    chess: { zh: '国际象棋', en: 'Chess', a: '#281f4a', b: '#120d22', ink: '#f2edf9', dim: '#aea4c6', ac: '#c0a2ff', btn: ['#f3d896', '#dfb968', '#c99b48'], on: '#2b1d07', pen: '#6a48b8',
      tag: { love: [['吃子很爽', 'Great captures']], idea: [['每日一题', 'Daily puzzle']], bug: [['走不了棋', 'Can’t move a piece']], hard: [['电脑太强', 'Computer too strong'], ['电脑太弱', 'Computer too weak']] } },
    cafe: { zh: '巷口茶餐厅', en: 'Corner Café', a: '#fffdf6', b: '#f3ebd6', ink: '#0f3d33', dim: '#4e6b62', ac: '#1f6f5c', btn: ['#3aa98c', '#2a8a72', '#1f6f5c'], on: '#ffffff', pen: '#1f6f5c', light: 1, solo: 1,
      tag: { love: [['做菜有意思', 'Fun cooking']], idea: [['新菜式', 'New dishes']], bug: [['客人不走了', 'A guest got stuck']], hard: [['客人太急', 'Guests too impatient'], ['赚钱太慢', 'Money comes slowly']] } },
    hoops: { zh: '弹弹投篮', en: 'Boing Hoops', a: '#35287a', b: '#1a1240', ink: '#fff8ee', dim: '#b9b0dd', ac: '#ffbf2e', btn: ['#ffe991', '#ffbf2e', '#d98a0c'], on: '#1b1240', pen: '#c2560f',
      tag: { love: [['机关有意思', 'Fun gadgets']], idea: [['新球场', 'New courts'], ['新机关', 'New gadgets']], bug: [['球卡住了', 'The ball got stuck']], hard: [['投不准', 'Hard to aim']] } },
    tails: { zh: '撒欢快跑', en: 'Tilty Tails', a: '#fff7e6', b: '#fbe7c3', ink: '#3a2618', dim: '#7d5f45', ac: '#d23f27', btn: ['#ff7a55', '#e2472f', '#b52f1b'], on: '#ffffff', pen: '#cf3d25', light: 1,
      tag: { love: [['小动物可爱', 'Cute animals'], ['跑起来过瘾', 'Fun to run']], idea: [['新动物', 'New animals'], ['新赛道', 'New tracks'], ['新衣服', 'New outfits']], bug: [['倾斜没反应', 'Tilt doesn’t work']], hard: [['不好转向', 'Hard to steer'], ['有点晕', 'Makes me dizzy']] } },
    dance: { zh: '霓虹舞步', en: 'Neon Steps', a: '#241a58', b: '#0c0a1e', ink: '#ffffff', dim: '#b3abdc', ac: '#25e0ff', btn: ['#ff86b8', '#ff3d8b', '#d41e6a'], on: '#ffffff', pen: '#cf2370',
      tag: { love: [['歌好听', 'Great songs'], ['舞者好看', 'Lovely dancers']], idea: [['新歌', 'New songs'], ['新衣服', 'New outfits']], bug: [['声音对不上', 'Sound is off beat']], hard: [['节拍踩不准', 'Hard to hit the beat'], ['箭头看不清', 'Arrows hard to read']] } },
  };
  // for every game; a game's own tags come first, and at most six are shown
  const TAGS = {
    love: [['画面好看', 'Looks great'], ['音乐好听', 'Great music'], ['和朋友玩开心', 'Fun with friends'], ['容易上手', 'Easy to learn'], ['停不下来', 'Can’t stop']],
    idea: [['新玩法', 'New ways to play'], ['新关卡', 'New levels'], ['更多奖励', 'More rewards'], ['和朋友一起玩', 'More with friends']],
    bug: [['卡住不动', 'It froze'], ['画面乱了', 'Looks broken'], ['没有声音', 'No sound'], ['进不了房间', 'Can’t join'], ['掉线了', 'Got cut off'], ['进度没了', 'Progress lost']],
    hard: [['太难', 'Too hard'], ['太简单', 'Too easy'], ['按钮太小', 'Buttons too small'], ['看不懂规则', 'Rules unclear'], ['有点卡', 'It stutters'], ['手机发热', 'Phone gets hot']],
  };
  const NOLEVELS = { hub: 1, poker: 1, mahjong: 1, xiangqi: 1, chess: 1, cipher: 1, moontide: 1, shiba: 1 };

  const KINDS = ['love', 'idea', 'bug', 'hard'];
  const WORDS = {
    zh: {
      title: n => n ? `说说《${n}》` : '说说这些游戏', sub: '写一句就行，作者会收到。', subCopy: '写一句就行，复制后发给作者。',
      kinds: { love: '喜欢', idea: '有想法', bug: '出问题', hard: '不顺手' }, group: '想说哪一种',
      ph: { any: '想说什么都行，一句也可以', want: '想玩什么游戏？写在这里', love: '哪里最好玩？', idea: '想加点什么？', bug: '当时在做什么？看到了什么？', hard: '哪里不顺手？' }, note: '想说的话',
      name: '称呼', namePh: '不填也行，想要回复就加微信号', close: '关闭',
      info: '会附上机型、版本和玩到哪里', see: '看看', hide: '收起',
      send: '寄出', copyBtn: '复制，发给作者', need: '先选一个，或者写一句',
      going: '正在寄…', slow: '网络有点慢，再等一下',
      sent: '寄出去了', thanks: n => (n ? `谢谢${n}，` : '谢谢你，') + '作者会看到的。', back: '回到游戏', backHub: '回到首页', again: '再写一封',
      bad: '没寄出去', badWhy: { off: '这台设备现在没有网络。', wall: '这个浏览器连不上寄信的服务，可能是短时间寄得太多，或者被广告拦截、VPN 挡住了。', no: n => `寄信的服务没有收下（${n}）。` }, gap: '', kept: '信已经存好，下次打开游戏会再寄。', retry: '再试一次', copy: '复制文字',
      full: '今天寄了很多封了', fullWhy: '明天可以接着寄。急的话，复制文字用微信发给作者。',
      copied: '复制好了', copiedWhy: '去微信粘贴，发给作者就行。', hand: '长按下面的字来复制', later: '上次没寄出的信，已经寄出去了', nudge: '玩得怎么样？写一句给作者',
      sentStamp: '已寄出', f: { where: '位置', device: '手机', browser: '浏览器', screen: '屏幕', page: '版本', open: '打开了', errors: '出错记录', time: '时间' }, mins: n => `${n} 分钟`, homePage: '首页',
      on: { lobby: '大厅', home: '大厅', title: '标题页', room: '房间', roomend: '房间结算', game: '对局中', play: '游戏中', result: '结算', review: '复盘', explore: '摆棋', map: '选关', songs: '选歌', wardrobe: '衣橱', settings: '设置', photo: '拍照',
        morning: '开店前', biz: '营业中', settle: '打烊结算', hub: '收工后' }, solo: '一个人玩', host: '联机，自己是房主', guest: '联机，在别人的房间', seats: (n, b) => `${n} 人${b ? `，其中电脑 ${b}` : ''}`,
      k: { hand: n => `第 ${n} 局`, level: n => `第 ${n} 关`, grade: n => `第 ${n} 级`, move: n => `第 ${n} 步`, bot: n => `电脑第 ${n} 档`, score: n => `${n} 分`, day: n => `第 ${n} 天`, mode: '玩法', step: '阶段', sunk: '已沉', keys: '操作', look: '外观', map: '地图', song: '歌', view: '画面', q: '画质', who: '角色', ping: '延迟', stage: '关卡', ex: '特殊玩法', rule: '规则', speed: '速度', lv: '难度', ms: '校准（毫秒）', bank: '存款', tables: n => `${n} 桌`, waiting: n => `${n} 组客人在等` },
      v: { mode: { ai: '和电脑下', pvp: '两个人同屏', points: '积分记录', teach: '新手教学' }, keys: { keys: '键盘' }, q: { auto: '自动' },
        step: { setup: '摆牌', swap: '换三张', que: '定缺', place: '放岛民', move: '走步', sink: '沉地', dol: '骑海豚', cr: '海怪行动', play: '进行中', end: '这局已结束', over: '已结束', preflop: '翻牌前', flop: '翻牌', turn: '转牌', river: '河牌', showdown: '比牌', done: '这局已结束', pause: '暂停', intro: '倒数', run: '跑着', race: '跑着' } },
    },
    en: {
      title: n => n ? `A note about ${n}` : 'A note about the games', sub: 'Write the maker a line.', subCopy: 'Write a line, copy it, send it to the maker.',
      kinds: { love: 'Love it', idea: 'Idea', bug: 'Problem', hard: 'Feels off' }, group: 'What kind of note',
      ph: { any: 'Anything you like. One line is fine', want: 'Which game would you like?', love: 'What is the best part?', idea: 'What would you add?', bug: 'What happened, and when?', hard: 'What feels off?' }, note: 'Your note',
      name: 'Name', namePh: 'Optional. Add an email for a reply', close: 'Close',
      info: 'Adds device, version and place in game', see: 'Show', hide: 'Hide',
      send: 'Send', copyBtn: 'Copy for the maker', need: 'Pick one, or write a line',
      going: 'Sending…', slow: 'Slow network, one moment',
      sent: 'It’s on its way', thanks: n => (n ? `Thank you, ${n}. ` : 'Thank you. ') + 'The maker will read it.', back: 'Back to the game', backHub: 'Back to the games', again: 'Write another',
      bad: 'Not sent', badWhy: { off: 'This device is offline.', wall: 'This browser can’t reach the mail service. Too many notes in a short time, an ad blocker or a VPN may be the reason.', no: n => `The mail service did not take it (${n}).` }, gap: ' ', kept: 'Your note is saved and goes out next time you open a game.', retry: 'Try again', copy: 'Copy the text',
      full: 'That’s a lot of notes today', fullWhy: 'You can send more tomorrow, or copy this one and send it to the maker.',
      copied: 'Copied', copiedWhy: 'Paste it into a chat with the maker.', hand: 'Press and hold the text to copy it', later: 'Your saved note has been sent', nudge: 'How is it going? Write the maker a line',
      sentStamp: 'SENT', f: { where: 'Place', device: 'Device', browser: 'Browser', screen: 'Screen', page: 'Version', open: 'Open for', errors: 'Faults', time: 'Time' }, mins: n => `${n} min`, homePage: 'Home page',
      on: { lobby: 'Lobby', home: 'Lobby', title: 'Title', room: 'Room', roomend: 'Room results', game: 'In a game', play: 'In a game', result: 'Results', review: 'Review', explore: 'Free board', map: 'Levels', songs: 'Songs', wardrobe: 'Wardrobe', settings: 'Settings', photo: 'Photo',
        morning: 'Before opening', biz: 'Open for guests', settle: 'Day results', hub: 'After work' }, solo: 'on my own', host: 'online, hosting', guest: 'online, in a room', seats: (n, b) => `${n} players${b ? `, ${b} bot${b > 1 ? 's' : ''}` : ''}`,
      k: { hand: n => `hand ${n}`, level: n => `level ${n}`, grade: n => `level ${n}`, move: n => `move ${n}`, bot: n => `bot level ${n}`, score: n => `${n} points`, day: n => `day ${n}`, mode: 'mode', step: 'phase', sunk: 'sunk', keys: 'controls', look: 'look', map: 'map', song: 'song', view: 'view', q: 'quality', who: 'character', ping: 'ping', stage: 'stage', ex: 'extras', rule: 'rule', speed: 'speed', lv: 'difficulty', ms: 'offset (ms)', bank: 'savings', tables: n => `${n} tables`, waiting: n => `${n} waiting` },
      v: { mode: { ai: 'against the computer', pvp: 'two on one screen', points: 'points book', teach: 'lesson' }, keys: { keys: 'keyboard' }, q: { auto: 'auto' },
        step: { setup: 'placing tiles', swap: 'swapping three', que: 'choosing the void suit', place: 'placing islanders', move: 'moving', sink: 'sinking a tile', dol: 'on the dolphin', cr: 'creatures', play: 'playing', end: 'round over', over: 'over', preflop: 'preflop', flop: 'flop', turn: 'turn', river: 'river', showdown: 'showdown', done: 'hand over', pause: 'paused', intro: 'countdown', run: 'running', race: 'running' } },
    },
  };

  // ----- drawings -----
  // one mark per game, the same drawings as on the home page
  const MARKS = {
    hub: '<path fill="currentColor" d="M10.5 3.2c.5 4.7 2.2 6.4 6.9 6.9-4.7.5-6.4 2.2-6.9 6.9-.5-4.7-2.2-6.4-6.9-6.9 4.7-.5 6.4-2.2 6.9-6.9zM18.3 14.2c.3 2.4 1.1 3.2 3.5 3.5-2.4.3-3.2 1.1-3.5 3.5-.3-2.4-1.1-3.2-3.5-3.5 2.4-.3 3.2-1.1 3.5-3.5z"/>',
    poker: '<path fill="currentColor" d="M12 2.6c2.3 3.5 8 6.4 8 11.1 0 2.6-1.9 4.4-4.3 4.4-1.3 0-2.4-.5-3.1-1.4.2 2.1.9 3.6 2.2 4.7H9.2c1.3-1.1 2-2.6 2.2-4.7-.7.9-1.8 1.4-3.1 1.4C5.9 18.1 4 16.3 4 13.7 4 9 9.7 6.1 12 2.6z"/>',
    mahjong: '<path fill="currentColor" fill-rule="evenodd" d="M8.3 2.5h7.4a2.8 2.8 0 0 1 2.8 2.8v13.4a2.8 2.8 0 0 1-2.8 2.8H8.3a2.8 2.8 0 0 1-2.8-2.8V5.3a2.8 2.8 0 0 1 2.8-2.8zM9.6 5.7a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM12 10.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM14.4 14.9a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z"/>',
    xiangqi: '<path fill="currentColor" fill-rule="evenodd" d="M12 2.2a9.8 9.8 0 1 1 0 19.6 9.8 9.8 0 0 1 0-19.6zM12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15z"/><path fill="currentColor" d="M7.3 9.4l2.5 2.1L12 7.6l2.2 3.9 2.5-2.1-1 5.7H8.3z"/>',
    cipher: '<path fill="currentColor" fill-rule="evenodd" d="M8.2 2.6a5.6 5.6 0 0 1 5.3 7.5l7.3 7.3v3.4h-3.9v-2.4h-2.4v-2.4h-2.3l-1.3-1.3A5.6 5.6 0 1 1 8.2 2.6zM6.8 5.3a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8z"/>',
    moontide: '<path fill="currentColor" d="M12 1.6l3.4 2.5v.7H8.6v-.7zM9.2 5.8h5.6v2.7H9.2zM9.9 9.5h4.2l.5 3.1H9.4zM9.2 13.8h5.6l.7 4.5H8.5z"/><path d="M17.4 5.1l3.6-1.5M17.6 7.9l3.8.9M6.6 5.1L3 3.6M6.4 7.9l-3.8.9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".7"/><path d="M2.6 20.8c1.6-1.3 3.1-1.3 4.7 0s3.1 1.3 4.7 0 3.1-1.3 4.7 0 3.1 1.3 4.7 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    shiba: '<path fill="currentColor" fill-rule="evenodd" d="M3.2 2.9l5.7 2.4a9.3 9.3 0 0 1 6.2 0l5.7-2.4.3 6.8c.7 1.1 1.1 2.4 1.1 3.7 0 4.5-4.3 7.9-10.2 7.9S1.8 17.9 1.8 13.4c0-1.3.4-2.6 1.1-3.7zM7.9 9.7a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5zM16.1 9.7a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5zM12 12.9c-2.3 0-4.2 1.5-4.2 3.3s1.9 3.1 4.2 3.1 4.2-1.3 4.2-3.1-1.9-3.3-4.2-3.3zM12 14.3c.9 0 1.6.5 1.6 1.1s-.7 1.2-1.6 1.2-1.6-.6-1.6-1.2.7-1.1 1.6-1.1z"/>',
    match: '<g fill="currentColor"><ellipse cx="5.3" cy="10.6" rx="2.1" ry="2.7" transform="rotate(-18 5.3 10.6)"/><ellipse cx="9.6" cy="6.1" rx="2.2" ry="2.9" transform="rotate(-6 9.6 6.1)"/><ellipse cx="14.4" cy="6.1" rx="2.2" ry="2.9" transform="rotate(6 14.4 6.1)"/><ellipse cx="18.7" cy="10.6" rx="2.1" ry="2.7" transform="rotate(18 18.7 10.6)"/><path d="M12 11.3c2.9 0 5.6 3.2 5.6 6 0 1.8-1.3 3-3.1 3-1 0-1.7-.5-2.5-.5s-1.5.5-2.5.5c-1.8 0-3.1-1.2-3.1-3 0-2.8 2.7-6 5.6-6z"/></g>',
    chess: '<g fill="currentColor" transform="translate(-.6 -.2) scale(.248)"><path d="M65.5 76.4c1.7-8.3 5.5-14.6 6.7-24.6 1.5-12.6-3.6-25.4-15.4-31.6l-2.9-9.1-6.6 6.4-3.9-6.2-2.8 9.2C33 23.6 25.6 32.4 21.9 43.6c-.9 2.8-.1 5.2 2.2 6.6 2.5 1.6 5.3 1.1 7.4-.8l6.8-6.1c2.6-1.7 5.5-1.8 8.3-.6-1.3 6.6-6.8 11.9-11 17.3-3.1 4-4.6 9.7-4.7 16.4z"/><path d="M20.5 88.5c0-5.4 3.4-8.3 7.6-8.3h43.8c4.2 0 7.6 2.9 7.6 8.3v1.1c0 1.6-1.3 2.9-2.9 2.9H23.4c-1.6 0-2.9-1.3-2.9-2.9z"/></g>',
    cafe: '<path fill="currentColor" d="M3.6 11.2h13.8l-1.3 7c-.3 1.8-1.8 2.6-5.6 2.6s-5.3-.8-5.6-2.6z"/><path d="M17.5 12.9c3.6 0 3.6 4.9-.8 4.9M7.7 8.1c-1.3-2 1.3-3.3 0-5.4M13.3 8.1c-1.3-2 1.3-3.3 0-5.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    hoops: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.9" stroke-width="2.4"/><path d="M3.2 12h17.6M12 3.2v17.6M6 5.6c3.1 3.6 3.1 9.2 0 12.8M18 5.6c-3.1 3.6-3.1 9.2 0 12.8"/></g>',
    dance: '<path fill="currentColor" fill-rule="evenodd" d="M8.2 5.2h11.1a2 2 0 0 1 1.9 2.4l-1.9 9.6a2 2 0 0 1-2 1.6H4.8a2 2 0 0 1-1.9-2.4l1.9-9.6a2 2 0 0 1 2-1.6zM13.1 7.7l-4.6 4.5h2.8l-.8 4h3.2l.8-4h2.8z"/><path d="M7.2 21.6h8.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M9.2 2.4h8.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    tails: '<path fill="currentColor" fill-rule="evenodd" transform="rotate(20 12 12)" d="M8.9 2.6h6.2a2.5 2.5 0 0 1 2.5 2.5v13.8a2.5 2.5 0 0 1-2.5 2.5H8.9a2.5 2.5 0 0 1-2.5-2.5V5.1a2.5 2.5 0 0 1 2.5-2.5zM12 11.7c-1.8 0-3.5 2-3.5 3.5 0 1.2.9 1.7 1.8 1.6.6-.1 1.1-.3 1.7-.3s1.1.2 1.7.3c.9.1 1.8-.4 1.8-1.6 0-1.5-1.7-3.5-3.5-3.5zM8.5 9.3a1.05 1.3 0 1 0 0 2.6 1.05 1.3 0 0 0 0-2.6zM10.8 7a1.05 1.4 0 1 0 0 2.8 1.05 1.4 0 0 0 0-2.8zM13.3 7a1.05 1.4 0 1 0 0 2.8 1.05 1.4 0 0 0 0-2.8zM15.5 9.3a1.05 1.3 0 1 0 0 2.6 1.05 1.3 0 0 0 0-2.6z"/><path d="M2.7 9.1c-.8 1.9-.8 3.9 0 5.8M21.3 9.1c.8 1.9.8 3.9 0 5.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  };
  const svg = (box, inner, cls) => `<svg class="${cls || ''}" viewBox="0 0 ${box}" aria-hidden="true" focusable="false">${inner}</svg>`;
  const LINE = 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"';
  const ICON = {
    love: `<path class="fl" d="M12 20.4C5.7 16 3 12.6 3 9.1c0-2.7 2.1-4.8 4.7-4.8 1.7 0 3.3 1 4.3 2.6 1-1.6 2.6-2.6 4.3-2.6C18.9 4.3 21 6.4 21 9.1c0 3.5-2.7 6.9-9 11.3z"/><path ${LINE} d="M12 20.4C5.7 16 3 12.6 3 9.1c0-2.7 2.1-4.8 4.7-4.8 1.7 0 3.3 1 4.3 2.6 1-1.6 2.6-2.6 4.3-2.6C18.9 4.3 21 6.4 21 9.1c0 3.5-2.7 6.9-9 11.3z"/><path ${LINE} opacity=".75" d="M6.4 9.3c0-1 .6-1.7 1.5-1.8"/>`,
    idea: `<g class="ray"><path ${LINE} d="M12 1.6v1.2M4.6 4.6l.9.9M19.4 4.6l-.9.9M1.9 11.4h1.2M20.9 11.4h1.2"/></g><path class="fl" d="M12 5.4a5.9 5.9 0 0 0-3.5 10.7c.6.5 1 1.1 1 1.8h5c0-.7.4-1.3 1-1.8A5.9 5.9 0 0 0 12 5.4z"/><path ${LINE} d="M12 5.4a5.9 5.9 0 0 0-3.5 10.7c.6.5 1 1.1 1 1.8h5c0-.7.4-1.3 1-1.8A5.9 5.9 0 0 0 12 5.4zM10 21h4"/>`,
    bug: `<g transform="rotate(-45 12 12)"><rect class="fl" x="1.6" y="7.7" width="20.8" height="8.6" rx="4.3"/><rect ${LINE} x="1.6" y="7.7" width="20.8" height="8.6" rx="4.3"/><path ${LINE} d="M8.1 7.7v8.6M15.9 7.7v8.6"/><g fill="currentColor"><circle cx="10.6" cy="10.6" r=".95"/><circle cx="13.4" cy="10.6" r=".95"/><circle cx="10.6" cy="13.4" r=".95"/><circle cx="13.4" cy="13.4" r=".95"/></g></g>`,
    hard: `<path class="fl" d="M9.4 13.4V6.9a1.6 1.6 0 0 1 3.2 0v4.6l4.6 1c1.4.3 2.3 1.6 2.1 3l-.5 3a3.7 3.7 0 0 1-3.6 3.1h-2.7c-1.2 0-2.3-.6-3-1.5l-3.1-4.2c-.5-.7-.4-1.7.3-2.2.7-.5 1.6-.4 2.2.2z"/><path ${LINE} d="M9.4 13.4V6.9a1.6 1.6 0 0 1 3.2 0v4.6l4.6 1c1.4.3 2.3 1.6 2.1 3l-.5 3a3.7 3.7 0 0 1-3.6 3.1h-2.7c-1.2 0-2.3-.6-3-1.5l-3.1-4.2c-.5-.7-.4-1.7.3-2.2.7-.5 1.6-.4 2.2.2z"/><path ${LINE} class="zig" d="M3.6 8.8l1.9-1.6-1.3-1.5 2-1.7M15.9 3.4l1.9 1.3-1.2 1.8 2.1 1.2"/>`,
    x: `<path ${LINE} stroke-width="2.3" d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>`,
    post: `<path ${LINE} d="M20.6 3.6L3.4 10.2c-.7.3-.7 1.2 0 1.5l6.2 2.4 2.5 6.3c.3.7 1.2.7 1.5 0z"/><path ${LINE} d="M20.6 3.6l-11 10.5"/>`,
    copy: `<rect ${LINE} x="8.4" y="8.4" width="11.6" height="11.6" rx="2.6"/><path ${LINE} d="M15.4 5.6V5A2.4 2.4 0 0 0 13 2.6H5A2.4 2.4 0 0 0 2.6 5v8A2.4 2.4 0 0 0 5 15.4h.6" transform="translate(1.4 1.4)"/>`,
    clip: `<path ${LINE} d="M20 11.4l-7.9 7.9a5 5 0 0 1-7.1-7.1l8-8a3.4 3.4 0 0 1 4.8 4.8l-7.9 7.9a1.7 1.7 0 0 1-2.4-2.4l7.2-7.2"/>`,
    tick: `<path ${LINE} stroke-width="3" d="M5 12.6l4.6 4.6L19 7.4"/>`,
  };
  // the outline of a stamp: a sheet with round bites along all four sides
  function perf(w, h, nx, ny) {
    const sx = w / nx, sy = h / ny, r = Math.min(sx, sy) * .29; let d = 'M0 0'; const f = v => +v.toFixed(2);
    for (let i = 0; i < nx; i++) d += `H${f(sx * (i + .5) - r)}a${f(r)} ${f(r)} 0 0 0 ${f(2 * r)} 0`; d += `H${w}`;
    for (let i = 0; i < ny; i++) d += `V${f(sy * (i + .5) - r)}a${f(r)} ${f(r)} 0 0 0 0 ${f(2 * r)}`; d += `V${h}`;
    for (let i = nx - 1; i >= 0; i--) d += `H${f(sx * (i + .5) + r)}a${f(r)} ${f(r)} 0 0 0 ${f(-2 * r)} 0`; d += 'H0';
    for (let i = ny - 1; i >= 0; i--) d += `V${f(sy * (i + .5) + r)}a${f(r)} ${f(r)} 0 0 0 0 ${f(-2 * r)}`;
    return d + 'Z';
  }
  const stampArt = id => `<path fill="#fffdf7" d="${perf(44, 52, 6, 7)}"/><rect x="4" y="4" width="36" height="44" rx="1.5" fill="var(--pen)"/><path d="M4 34q9-5 18 0t18 0v14H4z" fill="#fff" opacity=".13"/><g color="#fffaf0" transform="translate(8.8 12.6) scale(1.1)">${MARKS[id]}</g>`;
  const today = () => { const d = new Date(); return `${d.getMonth() + 1}.${d.getDate()}`; };
  // the round print of a post office: the game's mark, the date, and the wavy lines that cross a stamp out
  const printArt = (id, word) => `<g fill="none" stroke="currentColor"><circle cx="50" cy="50" r="45" stroke-width="3.4" stroke-dasharray="86 1.4 61 1.1 120 1.6"/><circle cx="50" cy="50" r="38.5" stroke-width="1.5" stroke-dasharray="52 1 90 1.6 70 1"/>` +
    `<path stroke-width="3" stroke-linecap="round" d="M98 34q8-6 16 0t16 0 16 0M100 46q8-6 16 0t16 0 16 0M100 58q8-6 16 0t16 0 16 0M98 70q8-6 16 0t16 0 16 0" stroke-dasharray="26 1.2 18 .9"/></g>` +
    `<g fill="currentColor" font-family='-apple-system,system-ui,"PingFang SC","Microsoft YaHei",sans-serif' font-weight="800" text-anchor="middle"><text x="50" y="29" font-size="${/^[A-Z]/.test(word) ? 12 : 12.5}" letter-spacing="1.2">${word}</text><text x="50" y="82" font-size="14" letter-spacing=".5">${today()}</text></g>` +
    `<g transform="translate(34.4 34) scale(1.3)">${MARKS[id]}</g>`;
  const heart = (x, y, s, c) => `<path class="${c || ''}" transform="translate(${x} ${y}) scale(${s})" d="M0 4.6C-5.4 1-7.6-1.6-7.6-4.3c0-2.2 1.7-3.9 3.8-3.9C-2.3-8.2-.9-7.4 0-6 .9-7.4 2.3-8.2 3.8-8.2c2.1 0 3.8 1.7 3.8 3.9C7.6-1.6 5.4 1 0 4.6z"/>`;
  const eyes = (dx, dy) => [64, 136].map(x => `<g class="eye" style="transform-origin:${x}px 109px"><ellipse cx="${x}" cy="109" rx="6" ry="7.5" fill="#3a2723"/><g class="pup"><circle cx="${x + 1.9 + dx}" cy="${106 + dy}" r="2.4" fill="#fff"/><circle cx="${x - 2 + dx}" cy="${112.2 + dy}" r="1.2" fill="#fff" opacity=".85"/></g></g>`).join('');
  const M = 'fill="none" stroke="#3a2723" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"';
  const arcs = `<path ${M} d="M56 111.5q8-10 16 0M128 111.5q8-10 16 0"/>`, laugh = '<path d="M89.5 117.5h21q0 13.5-10.5 13.5T89.5 117.5z" fill="#7a2a33"/><path d="M94 126.6q6-4.6 12 0-2.6 4.2-6 4.2t-6-4.2z" fill="#ff8f9c"/>';
  const brows = `<path ${M} stroke-width="2.4" d="M55 99.5l12.5-5M145 99.5l-12.5-5"/>`;
  const FACES = {
    idle: `<g class="alive">${eyes(0, 0)}</g><path ${M} d="M92.5 119.5q7.5 7.5 15 0"/>`,
    love: arcs + laugh,
    idea: `${eyes(1, -2.4)}<path ${M} stroke-width="2.4" d="M56.5 96.5q7.5-5 15 0M128.500 96.500q7.500-5 15 0"/><ellipse cx="100" cy="122.500" rx="4.200" ry="4.800" fill="#7a2a33"/>`,
    bug: `${eyes(0, .6)}${brows}<path ${M} d="M88 123q4-5 8 0t8 0 8 0"/>`,
    hard: `<path ${M} stroke-width="3" d="M57.500 102.500l12.500 7-12.500 7M142.500 102.500l-12.500 7 12.500 7"/><path ${M} d="M91 124.500q4.500-4.500 9-1.500t9-1.500"/>`,
    sad: `${eyes(0, 1.4)}${brows}<path ${M} d="M92.500 125q7.500-7.500 15 0"/>`,
    chew: `<path ${M} d="M56 107.500q8 8.500 16 0M128 107.500q8 8.500 16 0"/><g class="munch"><ellipse cx="100" cy="121.500" rx="7" ry="3.600" fill="#7a2a33"/></g>`,
    glad: arcs + laugh,
  };
  const wing = '<path d="M46 101C36 84 20 72 7 78c-3.500 1.600-3 5 .4 6.400-3.700 1.700-3.600 5.500.2 7-2.500 2.700-1.300 6.200 2.600 6.800-1 3.400 1.600 6 5.400 5.400C20 110 34 111 46 107z" fill="#fff" stroke="var(--rim)" stroke-width="2" stroke-linejoin="round"/><path d="M14 86q10 1 18 8M16.500 94q8 0 14 5" fill="none" stroke="var(--rim)" stroke-width="2" stroke-linecap="round" opacity=".75"/>';
  // the envelope. From back to front: wings, the inside, the open flap, the letter, the front pocket, the closed flap, the face, the stamp
  const envArt = id => svg('200 176',
    '<ellipse class="shade" cx="100" cy="163" rx="56" ry="6.500" fill="#000" opacity=".28"/>' +
    `<g class="wing wl">${wing}</g><g class="wing wr"><g transform="matrix(-1 0 0 1 200 0)">${wing}</g></g>` +
    '<g class="bod">' +
      '<path d="M36 77a15 15 0 0 1 15-15h98a15 15 0 0 1 15 15v56a15 15 0 0 1-15 15H51a15 15 0 0 1-15-15z" fill="var(--in)"/>' +
      '<g class="flapo"><path d="M38 70 93 21q7-6 14 0l55 49-4 6H42z" fill="var(--rim)"/><path d="M45 70 94.500 26.500q5.500-4.500 11 0L155 70z" fill="var(--pen)"/><path d="M60 70l37-32M75 70l27-24M90 70l17-15M140 70l-37-32M125 70 98 46M110 70 93 55" stroke="#fff" stroke-width="1.600" opacity=".25" fill="none"/></g>' +
      '<g class="slip"><rect x="52" y="24" width="96" height="92" rx="7" fill="#fffefa" stroke="var(--rim)" stroke-width="1.600"/><path d="M64 42h48M64 54h72M64 66h62M64 78h70" stroke="var(--pen)" stroke-width="3.400" stroke-linecap="round" opacity=".42"/><g fill="var(--pen)">' + heart(130, 42, .82) + '</g></g>' +
      '<path d="M36 78 93 107.500q7 3.600 14 0L164 78v55a15 15 0 0 1-15 15H51a15 15 0 0 1-15-15z" fill="url(#fbP)" stroke="var(--rim)" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M41 143.500 78 114M159 143.500 122 114" stroke="var(--rim)" stroke-width="1.800" stroke-linecap="round" opacity=".55" fill="none"/>' +
      '<g class="flapc"><path d="M36.500 78a15 15 0 0 1 14.500-16h98a15 15 0 0 1 14.500 16L108 111q-8 5-16 0z" fill="var(--rim)" opacity=".5"/><path d="M36 77a15 15 0 0 1 15-15h98a15 15 0 0 1 15 15l-57 30q-7 3.800-14 0z" fill="url(#fbF)" stroke="var(--rim)" stroke-width="2" stroke-linejoin="round"/></g>' +
      `<g class="cheek" fill="var(--blush)"><ellipse cx="50" cy="121.500" rx="7.500" ry="4.800"/><ellipse cx="150" cy="121.500" rx="7.500" ry="4.800"/></g>` +
      '<g class="face">' + Object.keys(FACES).map(k => `<g class="m m-${k}">${FACES[k]}</g>`).join('') + '</g>' +
      `<g class="seal"><circle cx="100" cy="102" r="9.500" fill="var(--pen)"/><circle cx="100" cy="102" r="9.500" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.500"/><g fill="#fff">${heart(100, 104.200, .62)}</g></g>` +
      `<g class="stick"><g transform="translate(133 116) rotate(9) scale(.74)">${stampArt(id)}</g></g>` +
      `<g class="hit"><g transform="translate(108 112) rotate(-13) scale(.52)" color="var(--pen)">${printArt(id, '')}</g></g>` +
    '</g>' +
    '<g class="prop p-love" fill="var(--pop)">' + heart(172, 52, 1.05, 'h1') + heart(30, 46, .8, 'h2') + heart(186, 76, .6, 'h3') + '</g>' +
    '<g class="prop p-idea" color="var(--pop)"><g transform="translate(82 6) scale(1.500)">' + ICON.idea + '</g></g>' +
    '<g class="prop p-bug"><path d="M154 80c5 7 7.500 10.500 7.500 14a7.500 7.500 0 0 1-15 0c0-3.500 2.500-7 7.500-14z" fill="#8fd3ff" stroke="#5aa9dc" stroke-width="1.600"/><g transform="translate(26 50) scale(1.250)" color="var(--pop)"><g style="--fl:.95;--flc:#ffe3c2">' + ICON.bug + '</g></g></g>' +
    `<g class="prop p-hard" color="var(--pop)"><path ${LINE} stroke-width="3" d="M160 50c-5-9 3-17 11-13s7 15-2 17-14-6-9-13 13-6 16 0 1 13-6 17"/></g>`);

  // ----- small helpers -----
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem('mh_fb_' + k)); return v === null || v === undefined ? d : v; } catch (e) { return d; } };
  const put = (k, v) => { try { if (v === null) localStorage.removeItem('mh_fb_' + k); else localStorage.setItem('mh_fb_' + k, JSON.stringify(v)); } catch (e) {} };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const zh = () => /^zh/i.test(document.documentElement.lang || '');
  const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const id = GAMES[FB.game] ? FB.game : 'hub';
  const words = () => WORDS[zh() ? 'zh' : 'en'];
  // the match-three game has three looks, each with its own name; the page's title carries it
  const nameIn = l => { const n = GAMES[id][l]; if (id !== 'match' || (l === 'zh') !== zh()) return n; return (document.title.split(' · ')[0] || n).trim(); };
  function look() { const g = GAMES[id]; return g.dark && document.documentElement.dataset.theme === 'mm' ? Object.assign({}, g, g.dark) : g; }
  const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
  function tagsFor(k) {
    const g = GAMES[id], own = (g.tag && g.tag[k]) || [];
    const all = own.concat(TAGS[k].filter(t => !(g.solo && /朋友|房间|掉线/.test(t[0])) && !(NOLEVELS[id] && t[0] === '新关卡') && !(id === 'hub' && /朋友|上手|停不|关卡|奖励|房间|掉线|太难|太简单|规则|发热|玩法|音乐|声音/.test(t[0]))));
    return all.slice(0, 6);
  }

  // ----- what goes along with a note -----
  let model = '';
  try { const u = navigator.userAgentData; if (u && u.getHighEntropyValues) u.getHighEntropyValues(['model', 'platformVersion']).then(v => { model = [v.model, v.platformVersion && u.platform ? u.platform + ' ' + v.platformVersion.split('.')[0] : ''].filter(Boolean).join(' · '); }, () => {}); } catch (e) {}
  // what the game says about the moment (FB.at), in words. A game gives { on: screen, S: its session, and a few more }; several games share the same kind of session
  function place(l) {
    const W = WORDS[l]; let o = null; try { o = FB.at ? FB.at(l) : null; } catch (e) { return '?'; } if (!o || typeof o !== 'object') return id === 'hub' ? W.homePage : String(o || '-').slice(0, 120);
    const out = [W.on[o.on] || o.on || '-'], S = o.S;
    if (S && (S.mode || S.room || S.view)) {
      const solo = S.mode === 'solo' || S.solo || (S.room && S.room.solo), seats = ((S.view && S.view.seats) || (S.room && S.room.seats) || []).filter(Boolean);
      out.push(solo ? W.solo : S.isHost || S.mode === 'host' ? W.host : W.guest); if (seats.length > 1) out.push(W.seats(seats.length, seats.filter(p => p.bot).length));
    }
    for (const k in o) { const x = o[k]; if (k === 'on' || k === 'S' || x === undefined || x === null || x === '' || x === 0 || x === false) continue; const v = (W.v[k] || {})[x] || x, f = W.k[k]; out.push(typeof f === 'function' ? f(v) : `${f || k} ${v}`); }
    return out.join(' · ').slice(0, 240);
  }
  function device() {
    const u = navigator.userAgent, m = (re, f) => { const x = re.exec(u); return x ? f(x) : ''; };
    return m(/iPhone OS ([\d_]+)/, x => 'iPhone · iOS ' + x[1].replace(/_/g, '.')) || m(/iPad.*?OS ([\d_]+)/, x => 'iPad · iOS ' + x[1].replace(/_/g, '.')) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1 ? 'iPad' : '') ||
      (/Android|HarmonyOS|OpenHarmony/.test(u) && model) || m(/(HarmonyOS|OpenHarmony)[ \/]?([\d.]*)/, x => (x[1] + ' ' + x[2]).trim()) || m(/Android ([\d.]+);\s*([^;)]*)/, x => x[2].replace(/\s*Build\/.*$/, '').replace(/^\w\w[-_]\w\w;?\s*/, '').trim() + ' · Android ' + x[1]) ||
      m(/Mac OS X ([\d_]+)/, () => 'Mac') || (/Windows/.test(u) ? 'Windows' : '') || (/Linux/.test(u) ? 'Linux' : navigator.platform || '?');
  }
  function browser(l) {
    const u = navigator.userAgent, L = [['MicroMessenger', '微信', 'WeChat'], ['QQ', 'QQ', 'QQ'], ['Weibo', '微博', 'Weibo'], ['HuaweiBrowser', '华为浏览器', 'Huawei Browser'], ['MiuiBrowser', '小米浏览器', 'Mi Browser'], ['VivoBrowser', 'vivo 浏览器', 'vivo Browser'],
      ['HeyTapBrowser', 'OPPO 浏览器', 'OPPO Browser'], ['SamsungBrowser', '三星浏览器', 'Samsung Internet'], ['UCBrowser', 'UC', 'UC'], ['MQQBrowser', 'QQ 浏览器', 'QQ Browser'], ['EdgiOS', 'Edge', 'Edge'], ['EdgA?', 'Edge', 'Edge'], ['CriOS', 'Chrome', 'Chrome'], ['FxiOS', 'Firefox', 'Firefox'], ['Firefox', 'Firefox', 'Firefox'], ['Chrome', 'Chrome', 'Chrome']];
    for (const [k, z, e] of L) { const x = new RegExp(k + '\\/([\\d]+(?:\\.\\d+)?)').exec(u); if (x) return (l === 'zh' ? z : e) + ' ' + x[1]; }
    const s = /Version\/([\d.]+).*Safari/.exec(u); return s ? 'Safari ' + s[1] : '?';
  }
  const two = n => String(n).padStart(2, '0');
  const stampTime = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
  function facts(l) {
    const W = WORDS[l], z = -new Date().getTimezoneOffset() / 60, v = new Date(document.lastModified);
    const mins = Math.max(1, Math.round(performance.now() / 60000)), errs = (FB.errs || []).map(e => (e.n > 1 ? e.n + '× ' : '') + e.s).join(' | ');
    return [['where', place(l)], ['device', device()], ['browser', browser(l)],
      ['screen', `${innerWidth} × ${innerHeight} @${+(window.devicePixelRatio || 1).toFixed(2)}`], ['page', isNaN(v) ? '?' : stampTime(v)], ['open', W.mins(mins)], ['time', stampTime(new Date()) + ` (UTC${z < 0 ? '' : '+'}${z})`]]
      .concat(errs ? [['errors', errs.slice(0, 700)]] : []);
  }

  // ----- sending -----
  const newId = () => Math.random().toString(36).slice(2, 7).toUpperCase();
  function letter(d) {
    const Z = WORDS.zh, kind = d.kind ? Z.kinds[d.kind] : '留言', g = GAMES[id].zh ? nameIn('zh') : '游戏主页', tags = d.tags.map(t => t[0]).join('、'), text = d.text.trim(), who = d.name.trim(), F = facts('zh');
    const line = (text || tags || kind).replace(/\s+/g, ' ').slice(0, 40), mail = /[\w.+-]+@[\w-]+\.[\w.-]+/.exec(who);
    const f = { subject: `游戏反馈 · ${g} · ${kind}${text || tags ? '：' + line : ''}`, from_name: who.slice(0, 40) || '玩家', message: text || tags || kind, game: `${g} (${id})`, kind, tags: tags || '-', name: who || '-' };
    if (mail) f.replyto = mail[0];
    F.forEach(([k, v]) => { f[k] = v; }); f.note = d.id;
    return f;
  }
  const plain = f => `【${f.game.replace(/ \(.*/, '')} · ${f.kind}】\n` + (f.tags !== '-' && f.tags !== f.message ? f.tags + '\n' : '') + f.message + (f.name !== '-' ? '\n—— ' + f.name : '') + `\n\n${f.device} · ${f.browser} · ${f.screen}\n${f.where} · ${f.page}` + (f.errors ? '\n' + f.errors : '');
  // why the last letter did not go: 'off' no network, 'wall' the service cannot be reached from this browser, else what the service said
  let why = '';
  async function post(f) {
    why = 'off'; if (!KEY || navigator.onLine === false) return false;
    // the service refuses some letters "for security reasons" because of how the facts are written (seen with "大厅 · 画面 立体版 · 操作 键盘 · …"). So the facts go with commas, and a letter that is refused goes again with less in it: without the facts, then with the plain words only
    for (let n = 0; n < 3; n++) {
      const g = lean(f, n); if (!g) break; if (n) await sleep(1200);
      if (await hand(g)) { why = ''; return true; }
      if (why.slice(0, 4) !== '400 ') break;
    }
    return false;
  }
  const CORE = ['subject', 'from_name', 'replyto', 'message', 'contact', 'game', 'kind', 'tags', 'name', 'id', 'note'];
  function lean(f, n) {
    const o = {}; if (n === 2 && /https?:/.test(f.message)) return null;   // a letter with a link is of no use without it
    Object.keys(f).forEach(k => { if (n && CORE.indexOf(k) < 0) return; let v = String(f[k]); if (k !== 'message') v = v.replace(/ · /g, '，'); if (n === 2 && k !== 'replyto') { try { v = v.replace(new RegExp('[^\\p{L}\\p{N}\\s，。！？' + (k === 'name' || k === 'contact' ? '@._-' : '') + ']+', 'gu'), ' ').replace(/ {2,}/g, ' ').trim() || '-'; } catch (e) {} } o[k] = v; });
    if (n) o.facts = n === 1 ? '没有附上，寄信的服务不收' : '没有附上，标点也去掉了，寄信的服务不收'; return o;
  }
  async function hand(f) {
    // some browsers refuse a request that may outlive the page (keepalive), so a second try goes without it. Only after a quick refusal: after a long wait the first one may have arrived
    for (const live of [true, false]) {
      const b = new FormData(), stop = window.AbortController ? new AbortController() : null, t0 = Date.now(), t = setTimeout(() => stop && stop.abort(), 15000);
      b.append('access_key', KEY); Object.keys(f).forEach(k => b.append(k, f[k]));
      try {
        const r = await fetch(POST, Object.assign({ method: 'POST', body: b, headers: { Accept: 'application/json' }, signal: stop ? stop.signal : undefined }, live ? { keepalive: true } : {})), j = await r.json().catch(() => ({}));
        if (j.success === true) return true;
        why = (r.status + ' ' + String(j.message || '')).trim().slice(0, 80); return false;
      } catch (e) { why = 'wall'; if (Date.now() - t0 > 4000) return false; } finally { clearTimeout(t); }
    }
    return false;
  }
  // a note waits here from the moment it is sent until it has arrived, so nothing is lost when the page is closed or the network is gone
  const queue = () => { const q = get('q', []), old = Date.now() - KEEP_DAYS * 864e5; return Array.isArray(q) ? q.filter(x => x && x.f && x.t > old) : []; };
  const keep = f => put('q', queue().filter(x => x.f.note !== f.note).concat({ t: Date.now(), n: 0, f }).slice(-KEEP_MAX));
  const drop = f => { const q = queue().filter(x => x.f.note !== f.note); put('q', q.length ? q : null); };
  const sentToday = () => { const d = get('d', {}); return d.d === new Date().toDateString() ? d.n : 0; };
  const count = () => put('d', { d: new Date().toDateString(), n: sentToday() + 1 });
  async function flush() {
    if (!KEY || FB.on) return; let n = 0;
    for (const x of queue()) {
      if (sentToday() >= DAY_MAX) break;
      if (await post(x.f)) { drop(x.f); count(); n++; } else { put('q', queue().map(y => y.f.note === x.f.note ? Object.assign(y, { n: y.n + 1 }) : y).filter(y => y.n < 12)); break; }
      await sleep(900);
    }
    if (n && !FB.on) toast(words().later);
  }
  // other letters to the maker that a game writes itself (the application for a coat in tails): kept and sent like a note. f.note tells them apart
  FB.mail = async f => {
    if (!KEY || sentToday() >= DAY_MAX) return false;
    keep(f); if (!await post(f)) return false;
    drop(f); count(); return true;
  };
  function copy(s) {
    const old = () => {
      const t = document.createElement('textarea'); t.value = s; t.readOnly = true; t.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;font-size:16px;-webkit-user-select:text;user-select:text'; document.body.appendChild(t);
      let ok = false; try { t.focus({ preventScroll: true }); t.select(); t.setSelectionRange(0, s.length); ok = document.execCommand('copy'); } catch (e) {} t.remove(); return ok;
    };
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(s).then(() => true, () => old()); } catch (e) {}
    return Promise.resolve(old());
  }

  // ----- the window -----
  const CSS = `
:host{all:initial!important;position:fixed!important;left:0!important;top:0!important;width:100%!important;height:100%!important;z-index:2147482000!important;display:block!important;pointer-events:none!important}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.w{position:absolute;inset:0;font:500 15px/1.45 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC","HarmonyOS Sans SC","MiSans","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif;color:var(--ink);-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-text-size-adjust:100%;text-align:left;letter-spacing:normal;pointer-events:auto;
  --rim:#c9a26b;--in:#dcbf8d;--blush:#ff9d9d}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;-webkit-appearance:none;appearance:none}
svg{display:block;overflow:visible}
.dim{position:absolute;inset:0;background:rgba(9,7,13,.64);opacity:0;transition:opacity .24s}
.on .dim{opacity:1}
.fit{position:absolute;left:0;right:0;top:0;height:100%;display:flex;justify-content:center;align-items:flex-end;padding:calc(env(safe-area-inset-top,0px) + var(--head,60px)) max(10px,env(safe-area-inset-right,0px)) calc(env(safe-area-inset-bottom,0px) + 10px) max(10px,env(safe-area-inset-left,0px));pointer-events:none}
.box{position:relative;width:100%;max-width:440px;max-height:100%;display:flex;flex-direction:column;opacity:0;transform:translateY(40px) scale(.97);transition:opacity .18s,transform .18s ease-in;pointer-events:auto}
.on .box{opacity:1;transform:none;transition:opacity .2s,transform .42s cubic-bezier(.2,1.25,.4,1)}
.card{position:relative;z-index:1;display:flex;flex-direction:column;min-height:0;border-radius:26px;background:linear-gradient(180deg,var(--a),var(--b));box-shadow:0 26px 60px rgba(0,0,0,.5),inset 0 1.5px 0 var(--top),inset 0 0 0 1px var(--line);overflow:hidden;outline:none}
.body{min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:18px 16px 2px;transition:opacity .16s;scrollbar-width:none}
.body::-webkit-scrollbar{display:none}
.hd{position:relative;display:flex;align-items:center;gap:12px;padding-right:38px;min-height:50px}
.hd .stamp{flex:none;width:42px;height:50px;transform:rotate(-6deg);filter:drop-shadow(0 2px 3px rgba(0,0,0,.28))}
.hd h2{font-size:20px;font-weight:800;line-height:1.25;text-wrap:balance}
.hd p{font-size:13.5px;color:var(--dim);line-height:1.4;margin-top:1px;text-wrap:balance}
.x{position:absolute;right:-6px;top:-8px;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:var(--dim)}
.x svg{width:20px;height:20px}
.kinds{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:14px}
.kind{position:relative;height:74px;border-radius:17px;background:var(--tile);box-shadow:inset 0 0 0 1.5px var(--line);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font-size:13.5px;font-weight:700;color:var(--ink);transition:background .16s,box-shadow .16s,transform .12s}
.kind svg{width:29px;height:29px;color:var(--ac)}
.fl{fill:var(--flc,currentColor);opacity:var(--fl,.2);transition:opacity .16s}
.kind:active{transform:scale(.95)}
.kind.sel{background:var(--pick);box-shadow:inset 0 0 0 2px var(--ac)}
.kind.sel svg{--fl:.55}
.kind.sel svg{animation:pop .42s cubic-bezier(.3,1.7,.5,1)}
@keyframes pop{0%{transform:scale(.72) rotate(-10deg)}60%{transform:scale(1.16) rotate(5deg)}100%{transform:none}}
.paper{position:relative;margin-top:12px;border-radius:14px;background:#fffaf0;color:#3a2b25;box-shadow:0 3px 0 rgba(0,0,0,.16),0 8px 20px rgba(0,0,0,.18);overflow:hidden;padding:15px 14px 4px}
.lt .paper{background:#fffefb;box-shadow:inset 0 0 0 1px rgba(90,60,30,.16),0 2px 0 rgba(90,60,30,.12),0 8px 18px rgba(90,60,30,.12)}
.paper::before{content:"";position:absolute;left:0;right:0;top:0;height:6px;background:repeating-linear-gradient(115deg,var(--pen) 0 13px,transparent 13px 22px,#a9b4c4 22px 35px,transparent 35px 44px)}
.tagw{display:grid;grid-template-rows:0fr;transition:grid-template-rows .26s cubic-bezier(.3,.9,.3,1)}
.tagw.open{grid-template-rows:1fr}
.tags{overflow:hidden;min-height:0;display:flex;flex-wrap:wrap;gap:7px;align-content:flex-start}
.tag{position:relative;height:32px;margin:1px 0;padding:0 12px;border-radius:99px;font-size:13.5px;font-weight:600;color:#5b463d;box-shadow:inset 0 0 0 1.4px rgba(90,64,50,.24);white-space:nowrap;transition:background .14s,color .14s,box-shadow .14s,transform .12s}
.tag::after{content:"";position:absolute;inset:-4px -3px}
.tag:active{transform:scale(.95)}
.tag.sel{background:var(--pen);color:#fff;box-shadow:none}
.tagw.open .tags{padding-bottom:8px}
textarea,input{font:500 16px/27px -apple-system,BlinkMacSystemFont,"PingFang SC","HarmonyOS Sans SC","MiSans","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif;color:#3a2b25;-webkit-text-fill-color:#3a2b25;background:none;border:0;border-radius:0;outline:none;width:100%;display:block;-webkit-user-select:text;user-select:text;-webkit-touch-callout:default;-webkit-appearance:none;appearance:none;caret-color:var(--pen)}
textarea{resize:none;height:81px;min-height:81px;max-height:189px;overflow:auto;overscroll-behavior:contain;background-image:linear-gradient(transparent 25.6px,rgba(120,90,60,.2) 25.6px,rgba(120,90,60,.2) 26.6px,transparent 26.6px);background-size:100% 27px;background-attachment:local;scrollbar-width:none}
::placeholder{color:#8d776a;-webkit-text-fill-color:#8d776a;opacity:1}
.sign{display:flex;align-items:center;gap:9px;height:42px;font-size:14px;font-weight:700;color:#7a6156;cursor:text}
.sign span{flex:none}
.sign input{flex:1;min-width:0;height:42px;font-size:16px}
.sign input::placeholder{font-size:13.5px}
.info{margin:10px 2px 0;font-size:12.5px;color:var(--dim)}
.info button{position:relative;display:flex;align-items:center;gap:5px;width:100%;min-height:26px;text-align:left;font-size:12.5px;line-height:1.35}
.info button::after{content:"";position:absolute;inset:-7px 0}
.info svg{flex:none;width:14px;height:14px;opacity:.85}
.info b{color:var(--ac);font-weight:700;margin-left:3px;white-space:nowrap}
dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:3px 12px;padding:9px 12px;margin:6px 0 4px;border-radius:12px;background:var(--tile);font-size:12px;line-height:1.45}
dl[hidden]{display:none}
dt{color:var(--dim)}
dd{color:var(--ink);overflow-wrap:anywhere;-webkit-user-select:text;user-select:text}
.ft{position:relative;flex:none;padding:10px 16px 16px;transition:opacity .16s}
.ft::before{content:"";position:absolute;left:16px;right:16px;top:0;height:1px;background:var(--line);opacity:0;transition:opacity .16s}
.more .ft::before{opacity:1}
.go{position:relative;display:flex;align-items:center;justify-content:center;gap:9px;width:100%;height:50px;border-radius:17px;font-size:17px;font-weight:800;color:var(--on);background:linear-gradient(180deg,var(--b1),var(--b2) 48%,var(--b3));box-shadow:inset 0 1.5px 0 rgba(255,255,255,.5),0 3px 0 rgba(0,0,0,.28),0 8px 18px rgba(0,0,0,.22);transition:transform .1s,box-shadow .1s,filter .2s,opacity .2s}
.go svg{width:21px;height:21px}
.go:active{transform:translateY(2px);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.5),0 1px 0 rgba(0,0,0,.28),0 3px 8px rgba(0,0,0,.2)}
.go.wait{filter:saturate(.35) brightness(.86);opacity:.72}
.lt .go.wait{filter:saturate(.3) brightness(1.02);opacity:.62}
.tip{position:absolute;left:0;right:0;top:-30px;margin:auto;width:max-content;max-width:90%;padding:7px 13px;border-radius:99px;background:#17131c;color:#fff;font-size:13px;font-weight:700;opacity:0;transform:translateY(6px);transition:opacity .16s,transform .16s;pointer-events:none;z-index:3}
.tip.on{opacity:1;transform:none}
.nudge .kind{animation:shake .4s}
@keyframes shake{25%{transform:translateX(-4px)}50%{transform:translateX(4px)}75%{transform:translateX(-2px)}}
:focus-visible{outline:2.5px solid var(--ac);outline-offset:2px}
.paper :focus-visible{outline-color:var(--pen)}
textarea:focus-visible,input:focus-visible,.card:focus-visible{outline:none}
.sign:focus-within span{color:var(--pen)}
/* the envelope looks over the edge of the card; from behind it, with its paws in front */
.env{position:absolute;z-index:0;left:50%;top:0;width:200px;height:176px;margin-left:-100px;transform-origin:100px 148px;transform:translateY(calc(-148px + 13px*var(--es,.68))) scale(var(--es,.68));pointer-events:none}
.env svg{width:200px;height:176px}
.paws{position:absolute;z-index:2;left:50%;top:-6px;width:0;height:0;pointer-events:none}
.paws i{position:absolute;width:16px;height:13px;border-radius:8px 8px 7px 7px;background:linear-gradient(180deg,#fffaf0,#f3e0bd);box-shadow:inset 0 0 0 1.4px var(--rim),0 2px 3px rgba(0,0,0,.25)}
.paws i:first-child{left:-41px}.paws i:last-child{left:25px}
.on .write .env .bod{animation:peek .5s cubic-bezier(.3,1.5,.5,1) .16s backwards}
@keyframes peek{from{transform:translateY(74px)}}
.on .write .paws i{animation:paw .26s cubic-bezier(.3,1.6,.5,1) .4s backwards}
@keyframes paw{from{transform:translateY(12px) scale(.6);opacity:0}}
.wing,.slip,.stick,.hit,.shade,.prop{opacity:0}
.flapo{transform-origin:100px 70px;transform:scaleY(0)}
.flapc{transform-origin:100px 64px}
.flapo,.flapc{transition:transform .15s ease-in-out}
.m{display:none}
.eye{animation:blink 4.6s infinite}
@keyframes blink{0%,93%,100%{transform:none}96%{transform:scaleY(.08)}}
.alive .pup{animation:look 9s infinite}
@keyframes look{0%,38%,100%{transform:none}42%,56%{transform:translateX(-3px)}60%,76%{transform:translateX(3px)}80%{transform:none}}
.down .alive .pup{animation:none;transform:translateY(4px);transition:transform .2s}
.prop{transition:opacity .15s}
.f-idle .m-idle,.f-love .m-love,.f-idea .m-idea,.f-bug .m-bug,.f-hard .m-hard,.f-sad .m-sad,.f-chew .m-chew,.f-glad .m-glad{display:block}
.write.f-love .p-love,.write.f-idea .p-idea,.write.f-bug .p-bug,.write.f-hard .p-hard{opacity:1}
.write.f-love .p-love path,.write.f-idea .p-idea>g,.write.f-bug .p-bug>*,.write.f-hard .p-hard path{animation:prop .5s cubic-bezier(.3,1.7,.5,1) backwards;transform-box:fill-box;transform-origin:50% 60%}
.p-love .h2{animation-delay:.08s!important}.p-love .h3{animation-delay:.16s!important}
@keyframes prop{from{scale:0;rotate:-30deg}}
.hop .bod{animation:hop .4s cubic-bezier(.3,.9,.4,1)!important}
@keyframes hop{30%{transform:translateY(-9px) scaleY(1.05)}70%{transform:translateY(1px) scaleY(.96)}}
.bod{transform-origin:100px 148px}
.m-chew .munch{transform-origin:100px 121px;animation:munch .32s ease-in-out infinite alternate}
@keyframes munch{from{transform:scale(.7,1.15)}to{transform:scale(1.1,.55)}}
/* sending: the envelope jumps into the card, eats the letter, gets its stamp and flies off */
.box:not(.write) .body,.box:not(.write) .ft{opacity:0;pointer-events:none;visibility:hidden;transition:opacity .16s,visibility 0s .16s}
.box:not(.write) .paws{opacity:0;transition:opacity .1s}
.scene{position:absolute;left:0;right:0;top:0;bottom:0;z-index:2;display:none;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 20px 18px;text-align:center;pointer-events:none}
.box:not(.write) .scene{display:flex}
.print{position:absolute;left:50%;top:34px;width:176px;height:120px;margin-left:-60px;color:var(--ac);opacity:0;transform:rotate(-12deg)}
.print svg{width:176px;height:120px}
.say{width:100%;pointer-events:auto}
.say h3{font-size:21px;font-weight:800;line-height:1.3}
.say p{font-size:14.5px;color:var(--dim);line-height:1.5;margin-top:4px;text-wrap:balance}
.say .go{margin-top:16px}
.say .alt{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:120px;height:42px;margin-top:6px;padding:0 16px;font-size:15px;font-weight:700;color:var(--ac)}
.say .alt svg{width:17px;height:17px}
.say .hand{max-height:120px;overflow:auto;text-align:left;margin-top:12px;padding:10px 12px;border-radius:12px;background:#fffaf0;color:#3a2b25;font-size:13px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}
.say.in>*{animation:rise .36s cubic-bezier(.2,.9,.3,1) backwards}
.say.late>*{animation-delay:.22s!important}.say.in>*:nth-child(2){animation-delay:.05s}.say.in>*:nth-child(3){animation-delay:.1s}.say.in>*:nth-child(4){animation-delay:.15s}
@keyframes rise{from{opacity:0;transform:translateY(12px)}}
.mid .env{z-index:3;transform:translateY(24px) scale(var(--em,1.04))}
.jump .env{animation:jump .62s cubic-bezier(.35,.1,.4,1)}
@keyframes jump{0%{z-index:0;transform:translateY(calc(-148px + 13px*var(--es,.68))) scale(var(--es,.68))}34%{z-index:0;transform:translateY(-206px) scale(.8) rotate(-5deg)}35%{z-index:3}74%{transform:translateY(30px) scale(calc(var(--em,1.04)*1.08),calc(var(--em,1.04)*.9))}88%{transform:translateY(17px) scale(calc(var(--em,1.04)*.97),calc(var(--em,1.04)*1.05))}100%{z-index:3;transform:translateY(24px) scale(var(--em,1.04))}}
.mid .shade{opacity:.28;transition:opacity .2s .4s}
.gape .flapc{transform:scaleY(0);transition-timing-function:ease-in}
.gape .flapo{transform:scaleY(1);transition-delay:.13s;transition-timing-function:ease-out}
.gape .seal{transform:translateY(-6px) scale(0);transition:transform .14s;transform-origin:100px 102px}
.seal{transition:transform .2s .1s;transform-origin:100px 102px}
.feed .slip{animation:feed .52s cubic-bezier(.45,0,.75,.6) forwards}
@keyframes feed{0%{opacity:0;transform:translateY(-92px) scale(1.18) rotate(-4deg)}22%{opacity:1}100%{opacity:1;transform:translateY(40px)}}
.chewing .bod{animation:nom .64s ease-in-out infinite!important}
@keyframes nom{50%{transform:scale(1.03,.965)}}
.out .slip{opacity:1;transform:translateY(-22px) rotate(-3deg);transition:transform .34s cubic-bezier(.3,1.5,.5,1) .16s}
.stuck .stick{animation:slam .26s cubic-bezier(.5,0,.9,.6) forwards;transform-origin:150px 134px}
@keyframes slam{from{opacity:0;transform:scale(2.2) rotate(18deg)}to{opacity:1;transform:none}}
.stuck .hit{animation:slam2 .2s cubic-bezier(.5,0,.9,.5) .36s forwards;transform-origin:134px 138px}
@keyframes slam2{from{opacity:0;transform:scale(1.9)}to{opacity:.92;transform:none}}
.stuck .bod{animation:thud .22s ease-out .54s!important}
@keyframes thud{30%{transform:scale(1.05,.9)}70%{transform:scale(.98,1.04)}}
.fly .wing{animation:wing .3s cubic-bezier(.3,1.6,.5,1) forwards}
.fly .wl{transform-origin:46px 102px}.fly .wr{transform-origin:154px 102px}
.fly .wl{animation:wingL .15s ease-in-out infinite alternate,wing .2s forwards}
.fly .wr{animation:wingR .15s ease-in-out infinite alternate,wing .2s forwards}
@keyframes wing{to{opacity:1}}
@keyframes wingL{from{transform:rotate(24deg) scale(.9)}to{transform:rotate(-20deg)}}
@keyframes wingR{from{transform:rotate(-24deg) scale(.9)}to{transform:rotate(20deg)}}
.fly .env{animation:away 1.15s cubic-bezier(.45,.02,.75,.5) .1s forwards}
@keyframes away{0%{transform:translateY(24px) scale(var(--em,1.04))}14%{transform:translate(-8px,34px) scale(calc(var(--em,1.04)*1.05),calc(var(--em,1.04)*.92)) rotate(-4deg)}42%{transform:translate(-46px,-70px) scale(.86) rotate(-9deg)}66%{transform:translate(18px,-150px) scale(.62) rotate(9deg)}84%{opacity:1}100%{transform:translate(210px,-420px) scale(.3) rotate(22deg);opacity:0}}
.fly .shade{opacity:0;transition:opacity .2s}
.left .print{animation:ink .3s ease-out forwards}
@keyframes ink{from{opacity:0;transform:rotate(-12deg) scale(1.08)}to{opacity:.95;transform:rotate(-12deg)}}
.gone .env{visibility:hidden}
/* a phone on its side: the four faces on the left, the paper on the right */
@media (max-height:480px) and (min-width:560px){
  .fit{align-items:center;padding-top:calc(env(safe-area-inset-top,0px) + 8px);padding-bottom:calc(env(safe-area-inset-bottom,0px) + 8px)}
  .box{max-width:740px}
  .write .env,.paws{display:none}
  .body{display:grid;grid-template-columns:minmax(210px,36%) minmax(0,1fr);grid-template-rows:auto auto 1fr;gap:0 14px;padding:14px 14px 0}
  .hd{grid-column:1;grid-row:1;padding-right:0}
  .hd h2{font-size:18px}
  .kinds{grid-column:1;grid-row:2;grid-template-columns:1fr 1fr;margin-top:10px}
  .kind{height:58px;flex-direction:row;gap:8px;font-size:14px}
  .kind svg{width:25px;height:25px}
  .paper{grid-column:2;grid-row:1/4;margin-top:0;align-self:start}
  .info{grid-column:1;grid-row:3;align-self:end}
  .info.open{grid-column:1/-1;grid-row:4}
  .x{display:none}
  .ft{padding:9px 14px 12px;display:flex;gap:10px}
  .ft .x2{display:grid}
  .go{height:44px}
  .print{top:14px;width:126px;margin-left:-43px}
  .print svg{width:126px;height:86px}
  .say .go{margin-top:10px;height:44px;max-width:340px;margin-left:auto;margin-right:auto}
  .say .alt{margin-top:2px;height:38px}
  .w{--em:.72}
  .mid .env{transform:translateY(-22px) scale(.72)}
}
/* the keyboard is up: all the room goes to the words */
.low.write .env,.low .paws{display:none}
.low .ft{padding-top:8px;padding-bottom:10px}
.x2{display:none;flex:none;width:44px;height:44px;border-radius:15px;place-items:center;color:var(--dim);box-shadow:inset 0 0 0 1.5px var(--line)}
.x2 svg{width:20px;height:20px}
@media (min-width:700px) and (min-height:481px),(min-height:900px){.fit{align-items:center}}
@media (hover:hover) and (pointer:fine){
  .kind:hover{background:var(--pick)}
  .tag:not(.sel):hover{box-shadow:inset 0 0 0 1.6px var(--pen);color:var(--pen)}
  .x:hover,.x2:hover,.info button:hover{color:var(--ink)}
  .go:not(.wait):hover{filter:brightness(1.06)}
  .say .alt:hover{text-decoration:underline;text-underline-offset:4px}
}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.01ms!important;transition-delay:0s!important}}
`;
  let host = null, root = null, ui = null;
  const el = html => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const defs = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="fbP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6e3"/><stop offset="1" stop-color="#f6e2bd"/></linearGradient><linearGradient id="fbF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbf1"/><stop offset="1" stop-color="#fbecd0"/></linearGradient></defs></svg>';

  function show(from) {
    if (FB.on) return;
    const W = words(), g = look(), hub = id === 'hub', live = !!KEY, back = document.activeElement, y0 = [window.scrollX, window.scrollY];
    const d = { id: newId(), kind: '', tags: [], text: '', name: '' }, saved = get('draft', null);
    let nick = ''; try { nick = JSON.parse(localStorage.getItem('mh_name')) || ''; } catch (e) {}
    d.name = String(get('name', '') || nick || '').slice(0, 60);
    if (saved && saved.g === id && Date.now() - saved.t < 2 * 864e5) { d.kind = KINDS.includes(saved.kind) ? saved.kind : ''; d.text = String(saved.text || '').slice(0, TEXT_MAX); d.tags = d.kind ? tagsFor(d.kind).filter(t => (saved.tags || []).includes(t[0])) : []; }
    // "want" is the button beside "more games": the note starts as an idea, and the first tag of that kind is chosen
    const want = from === 'want'; if (want && !d.text.trim()) { d.kind = 'idea'; d.tags = tagsFor('idea').slice(0, 1); }
    host = document.createElement('div'); host.id = 'fbwin'; root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CSS}</style>${defs}`;
    ui = el(`<div class="w${g.light ? ' lt' : ''}" lang="${zh() ? 'zh-CN' : 'en'}"><div class="dim"></div><div class="fit"><div class="box write f-idle">
      <div class="env">${envArt(id)}</div>
      <div class="card" role="dialog" aria-modal="true" aria-labelledby="fbT" tabindex="-1">
        <div class="body">
          <div class="hd">${svg('44 52', stampArt(id), 'stamp')}<div><h2 id="fbT"></h2><p></p></div><button class="x" data-x>${svg('24 24', ICON.x)}</button></div>
          <div class="kinds" role="group">${KINDS.map(k => `<button class="kind" data-k="${k}" aria-pressed="false">${svg('24 24', ICON[k])}<span>${W.kinds[k]}</span></button>`).join('')}</div>
          <div class="paper"><div class="tagw"><div class="tags"></div></div><textarea rows="3" maxlength="${TEXT_MAX}"></textarea><label class="sign"><span></span><input type="text" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false"></label></div>
          <div class="info"><button aria-expanded="false">${svg('24 24', ICON.clip)}<span></span><b></b></button><dl hidden></dl></div>
        </div>
        <div class="ft"><span class="tip" role="status"></span><button class="x2" data-x>${svg('24 24', ICON.x)}</button><button class="go wait" data-go>${svg('24 24', live ? ICON.post : ICON.copy)}<span></span></button></div>
        <div class="scene"><div class="print">${svg('150 100', printArt(id, W.sentStamp))}</div><div class="say" aria-live="polite"></div></div>
      </div>
      <div class="paws"><i></i><i></i></div></div></div></div>`);
    root.appendChild(ui);
    const $ = s => ui.querySelector(s), $$ = s => [...ui.querySelectorAll(s)], box = $('.box'), card = $('.card'), body = $('.body'), text = $('textarea'), name = $('.sign input'), say = $('.say'), go = $('.ft .go'), tagw = $('.tagw'), tags = $('.tags');
    const V = { '--a': g.a, '--b': g.b, '--ink': g.ink, '--dim': g.dim, '--ac': g.ac, '--on': g.on, '--b1': g.btn[0], '--b2': g.btn[1], '--b3': g.btn[2], '--pen': g.pen, '--pop': g.light ? '#ffd98a' : g.ac,
      '--line': rgba(g.ink, g.light ? .15 : .13), '--top': g.light ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.13)', '--tile': g.light ? 'rgba(255,255,255,.72)' : rgba(g.ink, .065), '--pick': rgba(g.ac, g.light ? .13 : .2) };
    for (const k in V) ui.style.setProperty(k, V[k]);
    $('h2').textContent = W.title(GAMES[id].zh ? nameIn(zh() ? 'zh' : 'en') : ''); $('.hd p').textContent = live ? W.sub : W.subCopy; $$('[data-x]').forEach(b => b.setAttribute('aria-label', W.close));
    $('.kinds').setAttribute('aria-label', W.group); text.setAttribute('aria-label', W.note); $('.sign span').textContent = W.name; name.placeholder = W.namePh; $('.info span').textContent = W.info; $('.info b').textContent = W.see; go.querySelector('span').textContent = live ? W.send : W.copyBtn;
    text.value = d.text; name.value = d.name;

    let state = 'write', shut = false, tipT = 0;
    const face = f => { box.className = box.className.replace(/\bf-\w+/, 'f-' + f); };
    const hop = () => { box.classList.remove('hop'); void box.offsetWidth; box.classList.add('hop'); };
    const ready = () => !!(d.kind || d.text.trim());
    const saveDraft = () => put('draft', ready() ? { g: id, t: Date.now(), kind: d.kind, tags: d.tags.map(t => t[0]), text: d.text } : null);
    const more = () => card.classList.toggle('more', body.scrollHeight - body.clientHeight - body.scrollTop > 6);
    const grow = () => { text.style.height = '81px'; text.style.height = Math.max(81, Math.min(189, text.scrollHeight)) + 'px'; };
    const sync = () => { go.classList.toggle('wait', !ready()); saveDraft(); more(); };
    function paintTags() {
      const k = d.kind, L = zh() ? 0 : 1; tagw.classList.toggle('open', !!k); if (!k) return;
      tags.innerHTML = ''; tagsFor(k).forEach(t => { const b = document.createElement('button'); b.className = 'tag'; b.textContent = t[L]; const on = d.tags.some(x => x[0] === t[0]); b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on);
        b.onclick = () => { const i = d.tags.findIndex(x => x[0] === t[0]); if (i >= 0) d.tags.splice(i, 1); else d.tags.push(t); b.classList.toggle('sel', i < 0); b.setAttribute('aria-pressed', i < 0); hop(); sync(); }; tags.appendChild(b); });
    }
    function pick(k, quiet) {
      d.kind = k; $$('.kind').forEach(b => { const on = b.dataset.k === k; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
      text.placeholder = W.ph[want && k === 'idea' ? 'want' : k || 'any']; face(k || 'idle'); paintTags(); if (!quiet) hop(); sync(); setTimeout(more, 300);
    }
    $$('.kind').forEach(b => { b.onclick = () => { if (b.dataset.k === d.kind) { d.tags = []; pick(''); } else { d.tags = []; pick(b.dataset.k); } }; });
    text.oninput = () => { d.text = text.value; grow(); sync(); };
    name.oninput = () => { d.name = name.value; put('name', d.name.trim() && d.name.trim() !== String(nick).trim() ? d.name.trim() : null); };
    text.onfocus = () => { box.classList.add('down'); setTimeout(reveal, 60); }; text.onblur = () => box.classList.remove('down'); name.onfocus = () => setTimeout(reveal, 60);
    // the line being written stays in sight when the keyboard takes half of the screen
    function reveal() {
      const a = root && root.activeElement; if (state !== 'write' || (a !== text && a !== name)) return;
      const v = body.getBoundingClientRect(), r = a.getBoundingClientRect(); if (r.bottom + 8 > v.bottom) body.scrollTop += r.bottom + 8 - v.bottom; else if (r.top - 8 < v.top) body.scrollTop -= v.top - r.top + 8;
    }
    body.onscroll = more;
    $('.info button').onclick = e => {
      const l = $('dl'), open = l.hidden; l.hidden = !open; $('.info').classList.toggle('open', open); e.currentTarget.setAttribute('aria-expanded', open); $('.info b').textContent = open ? W.hide : W.see;
      if (open) { l.textContent = ''; facts(zh() ? 'zh' : 'en').forEach(([k, v]) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = W.f[k]; b.textContent = v; l.append(a, b); }); setTimeout(() => body.scrollTo({ top: 9999, behavior: calm() ? 'auto' : 'smooth' }), 20); }
      more();
    };

    // one height to another, so that the card never jumps
    function resize(room) { const h = card.offsetHeight, to = room + say.offsetHeight + 18; card.style.height = h + 'px'; void card.offsetHeight; card.style.transition = 'height .34s cubic-bezier(.3,.9,.3,1)'; card.style.height = Math.min(to, box.parentNode.clientHeight - 16) + 'px'; }
    const free = () => { card.style.transition = ''; card.style.height = ''; };
    function tell(title, why, btns) {
      say.className = 'say'; say.innerHTML = '<h3></h3><p></p>'; say.querySelector('h3').textContent = title; say.querySelector('p').textContent = why || ''; if (!why) say.querySelector('p').remove();
      (btns || []).forEach(([label, fn, main, ic]) => { const b = document.createElement('button'); b.className = main ? 'go' : 'alt'; b.innerHTML = (ic ? svg('24 24', ICON[ic]) : '') + '<span></span>'; b.querySelector('span').textContent = label; b.onclick = fn; say.appendChild(b); });
      void say.offsetWidth; say.classList.add('in'); const b = say.querySelector('.go'); if (b && matchMedia('(pointer: fine)').matches) b.focus({ preventScroll: true });
    }
    const flat = () => innerHeight <= 480 && innerWidth >= 560, room = () => flat() ? 142 : 204;   // the place for the envelope over the words
    const only = (...c) => { box.className = 'box ' + c.join(' '); };
    const home = [hub ? W.backHub : W.back, () => close(), true];
    async function deliver(f) {
      const quick = calm(); state = 'going'; text.blur(); name.blur();
      const over = state === 'going' && box.classList.contains('mid');
      only('mid', over ? '' : 'jump', 'f-idea'); tell(W.going, ''); if (!over) say.classList.add('late'); resize(room() + 30); keep(f);
      const slow = setTimeout(() => { if (state === 'going') say.querySelector('h3').textContent = W.slow; }, 6000);
      const p = post(f);
      if (!quick) { await sleep(over ? 60 : 520); box.classList.add('gape'); await sleep(170); box.classList.add('feed'); await sleep(500); box.classList.remove('gape', 'feed'); }
      face('chew'); box.classList.add('chewing'); if (!quick) await sleep(620);
      const ok = await p; clearTimeout(slow); if (ok) { drop(f); count(); put('draft', null); }
      if (shut) return;
      if (ok) sent(d.name.trim()); else fail(f);
    }
    async function sent(who) {
      state = 'sent'; const q = calm(); only('mid', 'f-glad', 'stuck'); if (!q) await sleep(960); if (shut) return;
      const n = who.split(/[\s,，;；/／]/)[0]; only('mid', 'f-glad', 'fly', 'left'); if (q) box.classList.add('gone');
      tell(W.sent, W.thanks(/@|\d{5}|^wx/i.test(n) ? '' : n.slice(0, 12)), [home, [W.again, again]]); resize(flat() ? 116 : 168);
      if (!q) { await sleep(1300); if (!shut && state === 'sent') box.classList.add('gone'); }
    }
    function fail(f, full) {
      state = 'bad'; only('mid', 'f-sad', 'gape', 'out');
      tell(full ? W.full : W.bad, full ? W.fullWhy : (W.badWhy[why] && why !== 'no' ? W.badWhy[why] : W.badWhy.no(why)) + W.gap + W.kept, full ? [[W.copy, () => copied(f), true, 'copy']] : [[W.retry, () => deliver(f), true], [W.copy, () => copied(f), false, 'copy']]); resize(room());
    }
    async function copied(f) {
      const s = plain(f), ok = await copy(s); if (shut) return;
      state = 'copied'; const from = box.classList.contains('mid'); only('mid', from ? '' : 'jump', 'f-glad');
      if (ok) { if (!KEY) put('draft', null); tell(W.copied, W.copiedWhy, [home]); }
      else { tell(W.hand, '', [home]); const b = document.createElement('div'); b.className = 'hand'; b.textContent = s; say.insertBefore(b, say.children[1]); const r = document.createRange(); r.selectNodeContents(b); const S = getSelection(); S.removeAllRanges(); S.addRange(r); }
      resize(room());
    }
    function again() { d.id = newId(); d.kind = ''; d.tags = []; d.text = ''; text.value = ''; free(); only('write', 'f-idle'); state = 'write'; pick('', true); grow(); body.scrollTop = 0; card.focus({ preventScroll: true }); }
    function submit() {
      if (state !== 'write') return;
      if (!ready()) { const t = $('.tip'); t.textContent = W.need; t.classList.add('on'); box.classList.remove('nudge'); void box.offsetWidth; box.classList.add('nudge'); clearTimeout(tipT); tipT = setTimeout(() => { t.classList.remove('on'); box.classList.remove('nudge'); }, 1900); return; }
      const f = letter(d); if (!live) { copied(f); return; }
      if (sentToday() >= DAY_MAX) { fail(f, true); return; }
      deliver(f);
    }
    go.onclick = submit;

    // the part of the screen that is really free: above the keyboard, and not under a zoomed corner
    const vv = window.visualViewport, fit = $('.fit');
    function place() {
      const h = vv && vv.scale < 1.05 ? vv.height : innerHeight, top = vv && vv.scale < 1.05 ? vv.offsetTop : 0, tight = h < 520;
      fit.style.height = h + 'px'; fit.style.top = top + 'px'; ui.style.setProperty('--es', h < 600 ? '.56' : '.68'); ui.style.setProperty('--head', tight ? '8px' : h < 600 ? '42px' : '56px'); box.classList.toggle('low', tight);
      if (state === 'write') requestAnimationFrame(() => { if (shut) return; reveal(); more(); });
    }
    if (vv) { vv.addEventListener('resize', place); vv.addEventListener('scroll', place); } addEventListener('resize', place);
    // the games listen for touches on the whole page: nothing that happens in here may reach them
    ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'mousedown', 'mousemove', 'mouseup', 'click', 'dblclick', 'wheel', 'contextmenu', 'selectstart', 'dragstart', 'focusin', 'focusout', 'input', 'change', 'paste', 'copy', 'cut'].forEach(n => host.addEventListener(n, e => e.stopPropagation(), { passive: true }));
    ui.addEventListener('touchmove', e => { const s = e.target.closest('.body,textarea,.hand'); if ((!s || s.scrollHeight <= s.clientHeight + 1) && e.cancelable) e.preventDefault(); }, { passive: false });
    ui.addEventListener('wheel', e => { if (!e.target.closest('.body,.hand')) e.preventDefault(); }, { passive: false });
    $('.dim').onclick = () => { if (state !== 'going') close(); }; $$('[data-x]').forEach(b => { b.onclick = () => close(); });
    FB.key = e => {
      if (e.type !== 'keydown' || e.isComposing) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit(); }
      else if (e.key === 'Tab') {
        const L = $$('button,textarea,input').filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden'), i = L.indexOf(root.activeElement); if (!L.length) return;
        if (e.shiftKey ? i <= 0 : i === L.length - 1) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); }
      }
    };
    function close() {
      if (shut) return; shut = true; FB.on = false; FB.key = null; saveOnClose();
      if (vv) { vv.removeEventListener('resize', place); vv.removeEventListener('scroll', place); } removeEventListener('resize', place);
      const h = host; ui.classList.remove('on'); host = root = ui = null; setTimeout(() => h.remove(), 260);
      if (back && back.focus && back !== document.body) try { back.focus({ preventScroll: true }); } catch (e) {}
      // a phone moves the page up for its keyboard and does not always move it back
      setTimeout(() => { if (!FB.on && (window.scrollX !== y0[0] || window.scrollY !== y0[1])) window.scrollTo(y0[0], y0[1]); }, 60);
      try { dispatchEvent(new Event('fbclose')); } catch (e) {}
    }
    const saveOnClose = () => { if (state === 'write') saveDraft(); };
    FB.close = close; FB.on = true; hush();
    document.body.appendChild(host); pick(d.kind, true); grow(); place();
    requestAnimationFrame(() => requestAnimationFrame(() => ui && ui.classList.add('on')));
    card.focus({ preventScroll: true }); if (matchMedia('(hover: hover) and (pointer: fine)').matches) setTimeout(() => { if (!shut && state === 'write') text.focus({ preventScroll: true }); }, 380);
  }
  FB.show = show;

  // ----- small notes on the page itself -----
  const NOTE = `:host{all:initial!important;position:fixed!important;left:0!important;top:0!important;width:0!important;height:0!important;z-index:2147481000!important;display:block!important}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
.n{position:fixed;display:flex;align-items:center;gap:8px;max-width:calc(100vw - 20px);padding:9px 14px 9px 10px;border-radius:16px;border:0;background:#fffaf0;color:#3a2b25;font:700 14px/1.35 -apple-system,BlinkMacSystemFont,"PingFang SC","HarmonyOS Sans SC","Microsoft YaHei",system-ui,sans-serif;text-align:left;box-shadow:0 10px 28px rgba(0,0,0,.34),0 0 0 1px rgba(120,80,30,.16);-webkit-user-select:none;user-select:none;cursor:pointer;-webkit-appearance:none;appearance:none;opacity:0;transform:translateY(-6px) scale(.94);transition:opacity .2s,transform .34s cubic-bezier(.3,1.5,.5,1)}
.n.on{opacity:1;transform:none}
.n i{position:absolute;width:13px;height:13px;background:#fffaf0;border-radius:3px;transform:rotate(45deg)}
.n .e{flex:none;width:44px;height:30px;overflow:hidden;position:relative}
.n .e svg{position:absolute;left:-9px;top:-20px;width:62px;height:55px;overflow:visible;--rim:#c9a26b;--in:#dcbf8d;--blush:#ff9d9d}
.m,.wing,.slip,.stick,.hit,.shade,.prop,.flapo{display:none}.m-idle{display:block}
.toast{left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translate(-50%,-10px);cursor:default;pointer-events:none}
.toast.on{transform:translate(-50%,0)}
@media (prefers-reduced-motion:reduce){.n{transition:opacity .2s}}`;
  function note(cls, words, tap) {
    const h = document.createElement('div'); h.id = 'fbnote'; const r = h.attachShadow({ mode: 'open' }); r.innerHTML = `<style>${NOTE}</style>${defs}`;
    const n = document.createElement(tap ? 'button' : 'div'); n.className = 'n ' + cls; n.style.setProperty('--pen', look().pen); n.innerHTML = `<span class="e">${envArt(id)}</span><span class="t"></span>`; n.querySelector('.t').textContent = words; if (tap) n.onclick = tap; r.appendChild(n); document.body.appendChild(h);
    const off = () => { n.classList.remove('on'); setTimeout(() => h.remove(), 300); }; requestAnimationFrame(() => requestAnimationFrame(() => n.classList.add('on')));
    return { n, off };
  }
  function toast(s) { const t = note('toast', s); setTimeout(t.off, 3400); }

  // Few people look for a feedback button. After a while in a game, back in its lobby, the button gets one small pointer:
  // once per game, never twice in three days, and it goes away by itself. Without a key it stays away: who does not know the maker could not send the copied note anywhere.
  const NEED = 6, REST = 3 * 864e5; let tipOff = null;
  const hush = () => { if (tipOff) { tipOff(); tipOff = null; } };
  function freeButton() {
    for (const b of document.querySelectorAll('[data-fb="lobby"]')) {
      const r = b.getBoundingClientRect(); if (!r.width || r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) continue;
      const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (at && (b === at || b.contains(at))) return [b, r];
    }
    return null;
  }
  function tick() {
    if (document.hidden) return; const s = get('t', {}), m = s.m || (s.m = {}), seen = s.s || (s.s = {}); m[id] = +((m[id] || 0) + 1 / 3).toFixed(2); put('t', s);
    if (!KEY || FB.on || tipOff || id === 'hub' || seen[id] || m[id] < NEED || Date.now() - (s.l || 0) < REST || /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName)) return;
    const f = freeButton(); if (!f) return; seen[id] = 1; s.l = Date.now(); put('t', s); point(f[0], f[1]);
  }
  function point(b, r) {
    const t = note('tip', words().nudge, () => { hush(); show('tip'); }), n = t.n, a = document.createElement('i'), below = r.top < innerHeight / 2; n.appendChild(a);
    const w = n.offsetWidth, h = n.offsetHeight, x = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)); n.style.left = x + 'px'; n.style.top = (below ? r.bottom + 11 : r.top - h - 11) + 'px';
    a.style.left = Math.max(14, Math.min(w - 27, r.left + r.width / 2 - x - 6.5)) + 'px'; a.style[below ? 'top' : 'bottom'] = '-5px';
    const gone = e => { if (e && e.composedPath && e.composedPath().includes(n)) return; hush(); }, T = setTimeout(hush, 9000);
    tipOff = () => { clearTimeout(T); removeEventListener('pointerdown', gone, true); removeEventListener('resize', gone); removeEventListener('scroll', gone, true); t.off(); };
    addEventListener('pointerdown', gone, true); addEventListener('resize', gone); addEventListener('scroll', gone, true);
  }
  FB.point = () => { const f = freeButton(); if (f) point(f[0], f[1]); return !!f; };
  setInterval(tick, 20000);
  if (queue().length) setTimeout(flush, 5000);
})();
