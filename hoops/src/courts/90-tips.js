/* Boing Hoops: one line that says what is new on a court, shown under the ribbon when it starts. By the court's id, or by its kind. */
(function (B) {
  'use strict';
  B.TIPS = {
    // new gadgets
    ring: { zh: '穿过光环，球会顺着箭头加速', en: 'Through the ring, the ball speeds up along the arrow' }, oneway: { zh: '这种板只让球进，不让球出', en: 'These boards let the ball in, but not out' },
    pipe: { zh: '把球投进管口，它会从另一头出来', en: 'In at one end of the pipe, out at the other' }, bubble: { zh: '泡泡会带着球往上飘，到顶就破', en: 'A bubble carries the ball up, then bursts' },
    trap: { zh: '球砸得够重，活板门就会打开', en: 'Hit the trapdoor hard enough and it opens' }, turnstile: { zh: '球撞到转门，转门就会转', en: 'The ball itself turns the turnstile' },
    cookie: { zh: '饼干一碰就碎，先打个洞', en: 'Cookies crumble: make a hole first' }, brick: { zh: '砖块要敲两下才碎', en: 'Every brick takes two knocks' },
    gear: { zh: '齿轮往哪边转，球就往哪边甩', en: 'Gears fling the ball the way they turn' }, glove: { zh: '球一靠近，拳套就把它打上去', en: 'Come near a glove and it punches the ball up' },
    goalie: { zh: '守门员会跟着球跑，想办法骗开它', en: 'The goalie follows the ball: trick it' }, timed: { zh: '打中按钮，门只开一小会儿', en: 'Hit the button: the gate opens for a moment only' },
    push: { zh: '箱子挡住了篮筐，用球把它推开', en: 'A block covers the hoop: knock it aside' }, loose: { zh: '积木是挂着的，打中就会掉下来', en: 'The blocks only hang there: knock them down' },
    carry: { zh: '老鹰会抓住球，飞一段再放下', en: 'The eagle takes the ball along, then lets go' }, laser: { zh: '等激光灭了再投，碰到激光球就没了', en: 'Wait until the laser is off: it burns the ball' },
    slow: { zh: '在紫光里，球会变慢', en: 'In the violet light everything is slow' }, candy: { zh: '球穿过棉花糖会慢下来', en: 'Cotton candy slows the ball down' },
    geyser: { zh: '喷泉会把球往上冲', en: 'A geyser throws the ball up' }, rock: { zh: '石头一直往下掉，看准空档', en: 'Rocks keep falling: find the gap' },
    // odd balls
    beach: { zh: '沙滩球又大又轻，飞得很慢', en: 'A beach ball: big, light and slow' }, iron: { zh: '铁球很重，能撞穿砖墙', en: 'An iron ball: heavy, and it goes through walls' },
    rubber: { zh: '这个球怎么弹都不减速', en: 'This ball never gets tired of bouncing' }, boom: { zh: '这个球会拐弯飞回来', en: 'This ball turns round and comes back' },
    flap: { zh: '球在飞的时候点一下，它就拍一下翅膀', en: 'Tap while the ball flies: it flaps its wings' }, sizer: { zh: '穿过光环，球会变小', en: 'Through the ring, the ball gets small' },
    split: { zh: '穿过光环，一个球变三个', en: 'Through the ring, one ball becomes three' }, twinball: { zh: '你投一个球，对面会有一个一样的球一起飞', en: 'Your ball has a twin on the other side' },
    // odd hoops
    lean: { zh: '篮筐是歪的，平着投也能进', en: 'The hoops lean: a flat throw goes in' }, rope: { zh: '篮筐挂在绳子上晃，算好时间', en: 'The hoop swings on its rope: mind the timing' },
    shy: { zh: '球一靠近，篮筐就会躲开', en: 'Come near and the hoop runs away' }, eight: { zh: '篮筐一直绕着 8 字飞', en: 'The hoop flies a figure of eight' },
    chute: { zh: '篮筐挂着降落伞，一遍一遍往下落', en: 'The hoop comes down on a parachute, again and again' }, tug: { zh: '球撞到篮筐，篮筐就会滑走', en: 'Every knock slides the hoop along its rail' },
    turns: { zh: '盖着盖子的篮筐进不去，等它打开', en: 'A hoop with its lid on is shut: wait for it' }, gold: { zh: '上面的金篮筐很小，投进算两分', en: 'The small golden hoop up there counts double' },
    cross: { zh: '每人一个篮筐，投自己颜色的那个', en: 'Everybody has a hoop: yours has your colour' }, orbit2: { zh: '三个篮筐都能投，看准转过来的那个', en: 'All three hoops count: pick the one coming round' },
    // odd worlds
    rocking: { zh: '整条船在摇，球会跟着滚', en: 'The whole ship rocks, and the ball rolls' }, gflip: { zh: '重力会上下翻转，两个方向各有一个篮筐', en: 'Gravity turns over. There is a hoop for each way' },
    sway: { zh: '箭头指的方向才是下面', en: 'Down is where the arrow points' }, sides: { zh: '从左边飞出去，会从右边飞回来', en: 'Out on the left, back in on the right' },
    endless: { zh: '掉到底下的球，会从上面再掉下来', en: 'What falls out at the bottom comes back at the top' }, under: { zh: '水里的球飞不远，用力一点', en: 'Balls slow down under water: throw hard' },
    tide: { zh: '涨潮会淹住篮筐，等水退下去', en: 'High tide covers the hoop: wait for the water to fall' }, dark: { zh: '灯灭了，只看得见人、球和篮筐', en: 'The lights are out: only you, the ball and the hoop glow' },
    hole: { zh: '黑洞会吸走球，从旁边绕过去', en: 'A black hole swallows the ball: go round it' }, planet: { zh: '几乎没有重力，让星球把球带弯', en: 'Hardly any gravity: let the planet bend its way' },
    poles: { zh: '磁铁一会儿吸，一会儿推', en: 'The magnets pull, then push, then pull' }, ufo: { zh: '飞碟的光会把球吸上去', en: 'The saucer’s beam lifts the ball up' },
    // you move too
    blinkto: { zh: '球在飞的时候再按一下，你就会到球那里接着投', en: 'Press again while your ball flies: you are there, and throw on' }, icy: { zh: '每投一次，你都会往后滑，别掉下去', en: 'Every throw slides you back: do not fall off' },
    rise: { zh: '蓄力越久，脚下的柱子升得越高', en: 'The longer you charge, the higher you rise' }, runup: { zh: '蓄力的时候你会往前跑', en: 'You run forward while you charge' },
    swap: { zh: '每过 5 秒，两个人就换位置', en: 'Every 5 seconds you change places' }, onswing: { zh: '你坐在秋千上，荡到合适的地方再松手', en: 'You sit on a swing: let go at the right moment' },
    wheel: { zh: '两个人坐在摩天轮的两头，一直在转', en: 'You both ride the big wheel, on opposite sides' }, teeter: { zh: '你投球的时候自己会往下沉，对方会翘起来', en: 'A throw pushes your end down and lifts the other' },
    pogo: { zh: '你会一直蹦，蹦到高处再松手', en: 'You hop all the time: let go up high' },
    // mash-ups, by the court's id
    factory: { zh: '齿轮会甩球，拳套会打球，水管通到篮筐上面', en: 'Gears fling, gloves punch, and the pipe ends over the hoop' }, pirates: { zh: '船在摇，球飞进炮口会再打出去', en: 'The ship rocks, and the cannons fire what you put in' },
    arcade: { zh: '弹力球穿过光环会变成三个', en: 'A super bouncy ball, and the ring makes three of it' }, station: { zh: '上下左右都相通，重力很小', en: 'All sides are joined, and there is little gravity' },
    haunted: { zh: '很黑，幽灵会追着球跑', en: 'It is dark, and the ghosts follow the ball' }, circus: { zh: '穿过火圈，球会加速', en: 'Through the ring of fire, the ball speeds up' },
    demolition: { zh: '铁球能撞穿砖墙，小心炸弹', en: 'The iron ball breaks bricks. Mind the bombs' }, everything: { zh: '单向板、喷泉、落石和秋千篮筐都在这里', en: 'One-way boards, geysers, rocks and a swinging hoop' }
  };
})(typeof module !== 'undefined' && module.exports ? require('../levels.js') : window.BHL);
