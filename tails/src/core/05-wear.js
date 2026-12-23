/* Everything an animal can wear. Pieces that everybody can wear, and for every kind of animal two sets of its own that nobody else has.
   TT.WEAR = { name: [place on the body, price in snacks, kind it belongs to or '', set] } */
(function (g) {
  'use strict';
  const TT = g.TT = g.TT || {};
  const W = TT.WEAR = { strawhat: ['hat', 60], bow: ['hat', 60], party: ['hat', 90], wreath: ['hat', 120], santa: ['hat', 120], yuzu: ['hat', 160], crownhat: ['hat', 400], bell: ['neck', 60], scarf: ['neck', 90], bandana: ['neck', 90], shades: ['face', 150], pack: ['back', 180], cape: ['back', 260] };
  /* the sets: kind -> [[id, Chinese, English, { place: [piece, Chinese, English] }], ...] */
  const S = TT.SETS = {
    pig: [['chef', '小厨师', 'Little chef', { hat: ['toque', '厨师帽', 'Chef hat'], neck: ['kerchief', '格子领巾', 'Checked kerchief'], back: ['pans', '锅铲背包', 'Pots and pans'] }],
      ['pilot', '飞天小猪', 'Sky pilot', { hat: ['helm', '飞行皮帽', 'Flying cap'], neck: ['silk', '白丝巾', 'Silk scarf'], back: ['prop', '螺旋桨', 'Propeller'] }]],
    shiba: [['fest', '夏日祭', 'Summer festival', { hat: ['hachi', '祭典头巾', 'Festival headband'], neck: ['rope', '麻绳结', 'Festival rope'], back: ['happi', '祭典短褂', 'Happi coat'] }],
      ['samurai', '小武士', 'Little samurai', { hat: ['kabuto', '武士盔', 'Samurai helmet'], neck: ['gorget', '护颈甲', 'Neck armour'], back: ['banner', '背旗', 'Banners'] }]],
    corgi: [['guard', '小卫兵', 'Royal guard', { hat: ['bearskin', '高毛帽', 'Bearskin'], neck: ['goldcollar', '金扣红领', 'Gold-button collar'], back: ['drums', '小军鼓', 'Marching drum'] }],
      ['post', '小邮差', 'Post carrier', { hat: ['postcap', '邮差帽', 'Post cap'], neck: ['tie', '条纹领带', 'Striped tie'], back: ['mail', '邮包', 'Mail bags'] }]],
    cat: [['wizard', '小魔法师', 'Little wizard', { hat: ['wizhat', '魔法帽', 'Wizard hat'], face: ['rounds', '圆眼镜', 'Round glasses'], back: ['starcape', '星星斗篷', 'Star cape'] }],
      ['pirate', '小海盗', 'Little pirate', { hat: ['tricorn', '海盗帽', 'Pirate hat'], face: ['patch', '眼罩', 'Eye patch'], neck: ['coins', '金币项链', 'Coin necklace'], back: ['chest', '藏宝箱', 'Treasure chest'] }]],
    bunny: [['magic', '魔术师', 'Magician', { hat: ['tophat', '高礼帽', 'Top hat'], neck: ['bowtie', '红领结', 'Red bow tie'], back: ['cards', '扑克扇', 'Fan of cards'] }],
      ['fairy', '花仙子', 'Flower fairy', { hat: ['bluebell', '铃兰帽', 'Bellflower cap'], neck: ['petals', '花瓣领', 'Petal collar'], back: ['wings', '蝴蝶翅膀', 'Butterfly wings'] }]],
    lamb: [['sleepy', '睡衣派对', 'Pyjama party', { hat: ['nightcap', '睡帽', 'Nightcap'], face: ['sleepmask', '眼罩推额头', 'Sleep mask'], back: ['pillow', '小枕头', 'Pillow roll'] }],
      ['candy', '糖果屋', 'Candy house', { hat: ['cupcake', '蛋糕帽', 'Cupcake hat'], neck: ['candies', '糖果项链', 'Candy necklace'], back: ['lollies', '棒棒糖', 'Lollipops'] }]],
    redpanda: [['kungfu', '功夫小子', 'Kung fu kid', { hat: ['bamboohat', '竹斗笠', 'Bamboo hat'], neck: ['beads', '木珠串', 'Wooden beads'], back: ['gourd', '葫芦和木棍', 'Gourd and staff'] }],
      ['fire', '消防员', 'Firefighter', { hat: ['firehat', '消防帽', 'Fire helmet'], neck: ['firecollar', '反光衣领', 'Fire jacket collar'], back: ['hose', '水箱和水管', 'Tank and hose'] }]],
    capybara: [['spa', '泡温泉', 'Hot spring', { hat: ['towel', '头顶毛巾', 'Folded towel'], neck: ['yuzuring', '柚子圈', 'Ring of yuzu'], back: ['tub', '小木桶', 'Wooden tub'] }],
      ['angler', '钓鱼去', 'Gone fishing', { hat: ['buckethat', '渔夫帽', 'Bucket hat'], neck: ['fishline', '小鱼串', 'String of fish'], back: ['rod', '钓竿和鱼篓', 'Rod and creel'] }]],
    fox: [['sleuth', '小侦探', 'Detective', { hat: ['deerstalker', '侦探帽', 'Detective hat'], neck: ['checktie', '格子领结', 'Checked bow tie'], back: ['capelet', '格子披肩', 'Tweed capelet'] }],
      ['thief', '怪盗', 'Phantom thief', { face: ['mask', '黑面具', 'Black mask'], neck: ['longscarf', '红长巾', 'Long red scarf'], back: ['sack', '宝石袋', 'Bag of gems'] }]],
    croc: [['dentist', '小牙医', 'Little dentist', { hat: ['headmirror', '额头反光镜', 'Head mirror'], neck: ['teethring', '牙齿项链', 'String of teeth'], back: ['toothbrush', '大牙刷和牙膏', 'Giant toothbrush'] }],
      ['nile', '尼罗河小王', 'Child of the Nile', { hat: ['nemes', '条纹头巾', 'Striped head cloth'], neck: ['goldbib', '黄金宽项圈', 'Wide gold collar'], back: ['scarab', '圣甲虫翅膀', 'Winged scarab'] }],
      ['disco', '摇摆打碟手', 'Disc jockey', { hat: ['headphones', '发光耳机', 'Glowing headphones'], face: ['pixels', '像素墨镜', 'Pixel glasses'], neck: ['lightbeads', '荧光珠和唱片', 'Light beads and record'], back: ['boombox', '手提音响', 'Boombox'] }]],
    tiger: [['lion', '舞狮', 'Lion dance', { hat: ['lionhead', '狮头帽', 'Lion head'], neck: ['bigbells', '铃铛绒球圈', 'Bells and pompoms'], back: ['lionback', '狮被', 'Lion blanket'] }],
      ['boxer', '拳击冠军', 'Boxing champion', { hat: ['headgear', '拳击头盔', 'Headgear'], neck: ['medal', '金牌', 'Gold medal'], back: ['gloves', '拳击手套', 'Boxing gloves'] }]],
    panda: [['space', '宇航员', 'Astronaut', { hat: ['spacehelm', '太空头盔', 'Space helmet'], neck: ['spacering', '太空服领圈', 'Suit ring'], back: ['jetpack', '喷气背包', 'Jet pack'] }],
      ['bamboo', '竹林隐士', 'Bamboo hermit', { hat: ['leafhat', '竹叶帽', 'Bamboo leaf hat'], neck: ['teapot', '小茶壶', 'Tiny teapot'], back: ['basket', '竹笋背篓', 'Basket of shoots'] }]],
    deer: [['forest', '森林精灵', 'Forest spirit', { hat: ['mushroom', '蘑菇帽', 'Mushroom hat'], neck: ['acorns', '橡果项链', 'Acorn necklace'], back: ['leafcloak', '树叶斗篷', 'Leaf cloak'] }],
      ['sleigh', '圣诞驯鹿', 'Christmas deer', { hat: ['antlers', '彩灯鹿角', 'Antlers with lights'], face: ['rednose', '红鼻子', 'Red nose'], neck: ['harness', '雪橇铃铛', 'Sleigh bells'], back: ['gifts', '礼物堆', 'Pile of gifts'] }]],
    otter: [['diver', '潜水员', 'Diver', { face: ['divemask', '潜水镜', 'Diving mask'], neck: ['shells', '贝壳项链', 'Shell necklace'], back: ['airtank', '氧气瓶', 'Air tanks'] }],
      ['surf', '冲浪手', 'Surfer', { hat: ['visor', '花朵遮阳帽', 'Flower visor'], neck: ['lei', '花环', 'Flower lei'], back: ['surfboard', '冲浪板', 'Surfboard'] }]],
    hedgehog: [['rock', '摇滚明星', 'Rock star', { hat: ['mohawk', '彩虹鸡冠头', 'Rainbow mohawk'], face: ['starshades', '星星墨镜', 'Star glasses'], neck: ['studs', '铆钉项圈', 'Studded collar'], back: ['guitar', '电吉他', 'Electric guitar'] }],
      ['garden', '小园丁', 'Gardener', { hat: ['flowerpot', '花盆帽', 'Flowerpot hat'], neck: ['ladybirds', '瓢虫领巾', 'Ladybird scarf'], back: ['apples', '苹果筐', 'Basket of apples'] }]],
    duckling: [['rain', '下雨天', 'Rainy day', { hat: ['rainhat', '黄雨帽', 'Rain hat'], neck: ['raincollar', '雨衣领', 'Raincoat collar'], back: ['umbrella', '小雨伞', 'Umbrella'] }],
      ['sailor', '小水手', 'Little sailor', { hat: ['sailorcap', '水手帽', 'Sailor cap'], neck: ['sailorcollar', '水手领', 'Sailor collar'], back: ['lifebuoy', '救生圈', 'Lifebuoy'] }]],
    penguin: [['gent', '小绅士', 'Little gentleman', { hat: ['bowler', '圆礼帽', 'Bowler hat'], face: ['moustache', '翘胡子', 'Moustache'], neck: ['watch', '金怀表', 'Pocket watch'] }],
      ['ski', '滑雪去', 'Ski trip', { hat: ['beanie', '绒球毛线帽', 'Pompom beanie'], face: ['goggles', '滑雪镜', 'Ski goggles'], back: ['skis', '滑雪板', 'Skis'] }]],
  };
  const P = [{ hat: 90, neck: 80, face: 120, back: 160 }, { hat: 180, neck: 150, face: 200, back: 260 }, { hat: 220, neck: 180, face: 240, back: 300 }]; TT.WEARNAME = {};
  for (const k in S) S[k].forEach(([id, , , ps], i) => { for (const p in ps) { const n = k + '_' + ps[p][0]; W[n] = [p, P[i][p], k, id]; TT.WEARNAME[n] = [ps[p][1], ps[p][2]]; } });
  TT.WEAR_PLACE = {}; for (const k in W) { TT.WEAR_PLACE[k] = W[k][0]; if (W[k].length < 3) W[k].push('', ''); }
  /* may this kind wear it */
  TT.wearFor = (kind, n) => !!W[n] && (!W[n][2] || W[n][2] === kind);
  /* the set that is worn completely, or '' */
  TT.setOf = (kind, w) => { for (const [id, , , ps] of S[kind] || []) if (Object.keys(ps).every(p => w && w[p] === kind + '_' + ps[p][0])) return id; return ''; };
  /* what is left behind when running: name -> how many paw coins open it */
  TT.TRAILS = { hearts: 3, petals: 7, leaves: 12, stars: 17, bubbles: 23, snow: 30, notes: 38, rainbow: 48 };
  /* how close an animal is to its player: points needed for level 1 to 5 */
  TT.BOND = [0, 4, 11, 22, 40];
})(typeof window !== 'undefined' ? window : globalThis);
