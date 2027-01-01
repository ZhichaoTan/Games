/* Words for the Galaxy coat: what it is, applying for it, the permit, asking in a room. The author's page (src/star.html) has its own. */
(function () {
  'use strict';
  const T = TT.T;
  Object.assign(T.D, {
    gxName: ['星河', 'Galaxy'], gxHues: ['换颜色', 'Change the colour'], gxSub: ['特权皮肤，{0} 只动物，{1} 种颜色', '{0} animals, {1} colours, by permit'],
    gxF1: ['每只动物有自己的星座', 'Each animal has its own stars'], gxF2: ['每种颜色有自己的夜空，可以随时换颜色', 'Change the colour at any time'], gxF3: ['跑过的路上留下星星，冲刺时张开翅膀', 'A star trail, wings in a dash'], gxF4: ['只是好看，不会跑得更快', 'For looks only, not for speed'],
    gxHow: ['这件皮肤要向作者申请。作者同意以后才能穿。', 'You can wear it once the author says yes.'],
    gxWho: ['你的名字，作者靠它认出你', 'Your name, for the author'], gxAskB: ['申请星河', 'Ask for Galaxy'], gxAskOne: ['申请{0}', 'Ask for {0}'], gxAskAll: ['申请全部动物', 'Ask for all'], gxOne: ['只给{0}', 'Only {0}'], gxAllB: ['全部动物', 'All animals'], gxFor1: ['只给{0}穿', 'for {0} only'], gxForAll: ['给全部动物穿', 'for all animals'], gxNow: ['现在能穿的动物：{0}', 'May wear it now: {0}'], gxMore: ['{0}等 {1} 只', '{0} and {1} more'],
    gxMsg: ['我想申请撒欢快跑的星河皮肤，{2}。名字：{0}。点开这里就能同意：{1}', 'I would like to have the Galaxy coat in Tilty Tails, {2}. My name: {0}. Open this to say yes: {1}'],
    gxSend: ['发送', 'Send'], gxCopy: ['复制', 'Copy'], gxCopied: ['已复制，发给作者吧', 'Copied. Now send it to the author'],
    gxWait: ['作者同意以后，会回你一条开通链接。点开链接，星河就能穿了。', 'When the author says yes, you get a link back. Open it and the coat is yours.'],
    gxReach: ['微信名或邮箱，方便作者回你（可不填）', 'Your e-mail, for the answer (optional)'], gxMailing: ['正在寄给作者', 'Sending it to the author'], gxMailed: ['已经寄给作者', 'The author has your request'],
    gxNoMail: ['没有寄出去。请把这段话发给作者', 'It could not be sent. Please send this to the author'], gxSelf: ['也可以把这段话自己发给作者：', 'You can also send this to the author yourself:'],
    gxHave: ['已经有开通链接？', 'Do you have a link already?'], gxPaste: ['把开通链接粘贴在这里', 'Paste the link here'], gxGo: ['开通', 'Unlock'],
    gxBad: ['这条开通链接不对。请从头到尾重新复制一次。', 'This link does not work. Please copy it once more from start to end.'], gxLate: ['这条开通链接已经过期。可以再申请一次。', 'This link has run out. You can ask again.'], gxGone: ['作者已经撤回了这条开通链接。可以再申请一次。', 'The author has taken this link back. You can ask again.'],
    gxOut: ['作者撤回了星河皮肤。想穿的话，可以再申请。', 'The author has taken the Galaxy coat back. You can ask again.'], gxOut1: ['作者撤回了一部分星河皮肤：{0}。想穿的话，可以再申请。', 'The author has taken back the Galaxy coat of: {0}. You can ask again.'], gxOver: ['星河皮肤到期了。想穿的话，可以再申请。', 'Your time with the Galaxy coat is over. You can ask again.'],
    gxOther: ['这里开通不了', 'Not for this save'], gxOther1: ['它是给“{0}”开通的，编号 {1}。这个浏览器里没有这个编号的存档。', 'It is for {0}, number {1}. This browser has no save with that number.'], gxOther2: ['如果你平时用别的浏览器玩，先复制链接，再回到那个浏览器，打开：打扮，毛色，星河，把链接粘贴进去。', 'If you usually play in another browser, copy the link and go back there. Open Dress up, Coat, Galaxy, and paste it.'], gxLink: ['复制开通链接', 'Copy the link'],
    gxYes: ['星河开通了', 'Galaxy is yours'], gxNo: ['第 {0} 号', 'No. {0}'], gxFor: ['送给 {0}', 'For {0}'], gxEver: ['一直有效', 'For good'], gxTo: ['用到 {0}', 'Until {0}'], gxDone: ['跑起来', 'Let’s run'],
    gxCard: ['开通证', 'Permit'], gxEvery: ['动物都穿这个颜色', 'This colour for all'], gxEveryN: ['这 {0} 只都穿这个颜色', 'This colour for all {0}'], gxAdmin: ['给别人开通', 'Give permits'],
    gxNear: ['作者就在这个房间里，可以直接申请', 'The author is in this room. You can ask right here'], gxTold: ['已经告诉作者，等作者回答', 'The author has been told. Wait for the answer'], gxNay: ['作者这次没有同意', 'The author said no this time'],
    gxWants: ['{0} 想要星河皮肤', '{0} would like the Galaxy coat'], gxOk: ['同意', 'Yes'], gxNop: ['不同意', 'No'], gxGave: ['已经给 {0} 开通，第 {1} 号', '{0} has it now, no. {1}'], sy_star: ['{0} 穿上了星河', '{0} put on the Galaxy coat'],
    phSky: ['星空', 'Starry sky'], phWing: ['翅膀', 'Wings'],
  });
})();
