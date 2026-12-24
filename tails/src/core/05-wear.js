/* Everything an animal can wear. Pieces that everybody can wear, and for every kind of animal three sets of its own that nobody else has.
   TT.WEAR = { name: [place on the body, price in snacks, kind it belongs to or '', set] } */
(function (g) {
  'use strict';
  const TT = g.TT = g.TT || {};
  const W = TT.WEAR = { strawhat: ['hat', 60], bow: ['hat', 60], party: ['hat', 90], wreath: ['hat', 120], santa: ['hat', 120], yuzu: ['hat', 160], crownhat: ['hat', 400], bell: ['neck', 60], scarf: ['neck', 90], bandana: ['neck', 90], shades: ['face', 150], pack: ['back', 180], cape: ['back', 260] };
  /* the sets: kind -> [[id, Chinese, English, { place: [piece, Chinese, English] }], ...] */
  const S = TT.SETS = {
    pig: [['chef', '小厨师', 'Little chef', { hat: ['toque', '厨师帽', 'Chef hat'], neck: ['kerchief', '格子领巾', 'Checked kerchief'], back: ['pans', '锅铲背包', 'Pots and pans'] }],
      ['pilot', '飞天小猪', 'Sky pilot', { hat: ['helm', '飞行皮帽', 'Flying cap'], neck: ['silk', '白丝巾', 'Silk scarf'], back: ['prop', '螺旋桨', 'Propeller'] }],
      ['luck', '招财小猪', 'Lucky pig', { hat: ['ingot', '金元宝帽', 'Gold ingot hat'], neck: ['knot', '铜钱红绳', 'Red cord with coins'], back: ['fubag', '大福袋', 'Big lucky bag'] }]],
    shiba: [['fest', '夏日祭', 'Summer festival', { hat: ['hachi', '祭典头巾', 'Festival headband'], neck: ['rope', '麻绳结', 'Festival rope'], back: ['happi', '祭典短褂', 'Happi coat'] }],
      ['samurai', '小武士', 'Little samurai', { hat: ['kabuto', '武士盔', 'Samurai helmet'], neck: ['gorget', '护颈甲', 'Neck armour'], back: ['banner', '背旗', 'Banners'] }],
      ['build', '小工程师', 'Little builder', { hat: ['hardhat', '安全帽', 'Hard hat'], neck: ['vest', '反光背心领', 'Safety vest collar'], back: ['toolbox', '工具箱', 'Toolbox'] }]],
    corgi: [['guard', '小卫兵', 'Royal guard', { hat: ['bearskin', '高毛帽', 'Bearskin'], neck: ['goldcollar', '金扣红领', 'Gold-button collar'], back: ['drums', '小军鼓', 'Marching drum'] }],
      ['post', '小邮差', 'Post carrier', { hat: ['postcap', '邮差帽', 'Post cap'], neck: ['tie', '条纹领带', 'Striped tie'], back: ['mail', '邮包', 'Mail bags'] }],
      ['knight', '小骑士', 'Little knight', { hat: ['helmet', '羽毛头盔', 'Plumed helmet'], neck: ['chainmail', '锁子甲领', 'Chain mail collar'], back: ['shield', '盾牌和长枪', 'Shield and lance'] }]],
    cat: [['wizard', '小魔法师', 'Little wizard', { hat: ['wizhat', '魔法帽', 'Wizard hat'], face: ['rounds', '圆眼镜', 'Round glasses'], back: ['starcape', '星星斗篷', 'Star cape'] }],
      ['pirate', '小海盗', 'Little pirate', { hat: ['tricorn', '海盗帽', 'Pirate hat'], face: ['patch', '眼罩', 'Eye patch'], neck: ['coins', '金币项链', 'Coin necklace'], back: ['chest', '藏宝箱', 'Treasure chest'] }],
      ['painter', '小画家', 'Little painter', { hat: ['beret', '贝雷帽', 'Beret'], neck: ['smock', '颜料围巾', 'Paint-spotted scarf'], back: ['easel', '画板和画笔', 'Canvas and brushes'] }]],
    bunny: [['magic', '魔术师', 'Magician', { hat: ['tophat', '高礼帽', 'Top hat'], neck: ['bowtie', '红领结', 'Red bow tie'], back: ['cards', '扑克扇', 'Fan of cards'] }],
      ['fairy', '花仙子', 'Flower fairy', { hat: ['bluebell', '铃兰帽', 'Bellflower cap'], neck: ['petals', '花瓣领', 'Petal collar'], back: ['wings', '蝴蝶翅膀', 'Butterfly wings'] }],
      ['ballet', '芭蕾舞者', 'Ballet dancer', { hat: ['tiara', '水晶头冠', 'Crystal tiara'], neck: ['ribbon', '缎带蝴蝶结', 'Satin ribbon'], back: ['tutu', '蓬蓬裙', 'Tutu'] }]],
    lamb: [['sleepy', '睡衣派对', 'Pyjama party', { hat: ['nightcap', '睡帽', 'Nightcap'], face: ['sleepmask', '眼罩推额头', 'Sleep mask'], back: ['pillow', '小枕头', 'Pillow roll'] }],
      ['candy', '糖果屋', 'Candy house', { hat: ['cupcake', '蛋糕帽', 'Cupcake hat'], neck: ['candies', '糖果项链', 'Candy necklace'], back: ['lollies', '棒棒糖', 'Lollipops'] }],
      ['angel', '小天使', 'Little angel', { hat: ['halo', '光环', 'Halo'], neck: ['starstring', '星星项链', 'String of stars'], back: ['featherwings', '白羽毛翅膀', 'Feather wings'] }]],
    redpanda: [['kungfu', '功夫小子', 'Kung fu kid', { hat: ['bamboohat', '竹斗笠', 'Bamboo hat'], neck: ['beads', '木珠串', 'Wooden beads'], back: ['gourd', '葫芦和木棍', 'Gourd and staff'] }],
      ['fire', '消防员', 'Firefighter', { hat: ['firehat', '消防帽', 'Fire helmet'], neck: ['firecollar', '反光衣领', 'Fire jacket collar'], back: ['hose', '水箱和水管', 'Tank and hose'] }],
      ['climb', '登山家', 'Mountaineer', { hat: ['headlamp', '头灯毛线帽', 'Knitted hat with lamp'], neck: ['climbrope', '登山绳', 'Climbing rope'], back: ['hikepack', '大登山包', 'Big hiking pack'] }]],
    capybara: [['spa', '泡温泉', 'Hot spring', { hat: ['towel', '头顶毛巾', 'Folded towel'], neck: ['yuzuring', '柚子圈', 'Ring of yuzu'], back: ['tub', '小木桶', 'Wooden tub'] }],
      ['angler', '钓鱼去', 'Gone fishing', { hat: ['buckethat', '渔夫帽', 'Bucket hat'], neck: ['fishline', '小鱼串', 'String of fish'], back: ['rod', '钓竿和鱼篓', 'Rod and creel'] }],
      ['fruit', '水果摊主', 'Fruit seller', { hat: ['melon', '西瓜皮帽', 'Watermelon hat'], neck: ['fruits', '水果花环', 'Garland of fruit'], back: ['crate', '水果筐', 'Crate of fruit'] }]],
    fox: [['sleuth', '小侦探', 'Detective', { hat: ['deerstalker', '侦探帽', 'Detective hat'], neck: ['checktie', '格子领结', 'Checked bow tie'], back: ['capelet', '格子披肩', 'Tweed capelet'] }],
      ['thief', '怪盗', 'Phantom thief', { face: ['mask', '黑面具', 'Black mask'], neck: ['longscarf', '红长巾', 'Long red scarf'], back: ['sack', '宝石袋', 'Bag of gems'] }],
      ['cowboy', '西部牛仔', 'Cowboy', { hat: ['cowboyhat', '牛仔帽', 'Cowboy hat'], neck: ['starbadge', '警长领巾', 'Sheriff scarf'], back: ['saddle', '马鞍和绳圈', 'Saddle and rope'] }]],
    croc: [['dentist', '小牙医', 'Little dentist', { hat: ['headmirror', '额头反光镜', 'Head mirror'], neck: ['teethring', '牙齿项链', 'String of teeth'], back: ['toothbrush', '大牙刷和牙膏', 'Giant toothbrush'] }],
      ['nile', '尼罗河小王', 'Child of the Nile', { hat: ['nemes', '条纹头巾', 'Striped head cloth'], neck: ['goldbib', '黄金宽项圈', 'Wide gold collar'], back: ['scarab', '圣甲虫翅膀', 'Winged scarab'] }],
      ['disco', '摇摆打碟手', 'Disc jockey', { hat: ['headphones', '发光耳机', 'Glowing headphones'], face: ['pixels', '像素墨镜', 'Pixel glasses'], neck: ['lightbeads', '荧光珠和唱片', 'Light beads and record'], back: ['boombox', '手提音响', 'Boombox'] }]],
    tiger: [['lion', '舞狮', 'Lion dance', { hat: ['lionhead', '狮头帽', 'Lion head'], neck: ['bigbells', '铃铛绒球圈', 'Bells and pompoms'], back: ['lionback', '狮被', 'Lion blanket'] }],
      ['boxer', '拳击冠军', 'Boxing champion', { hat: ['headgear', '拳击头盔', 'Headgear'], neck: ['medal', '金牌', 'Gold medal'], back: ['gloves', '拳击手套', 'Boxing gloves'] }],
      ['emperor', '小皇帝', 'Little emperor', { hat: ['mian', '珠帘皇冠', 'Crown with bead curtains'], neck: ['cloudcollar', '云肩', 'Cloud collar'], back: ['dragonrobe', '金龙披风', 'Golden dragon cape'] }]],
    panda: [['space', '宇航员', 'Astronaut', { hat: ['spacehelm', '太空头盔', 'Space helmet'], neck: ['spacering', '太空服领圈', 'Suit ring'], back: ['jetpack', '喷气背包', 'Jet pack'] }],
      ['bamboo', '竹林隐士', 'Bamboo hermit', { hat: ['leafhat', '竹叶帽', 'Bamboo leaf hat'], neck: ['teapot', '小茶壶', 'Tiny teapot'], back: ['basket', '竹笋背篓', 'Basket of shoots'] }],
      ['rider', '外卖小哥', 'Delivery rider', { hat: ['ridehelm', '竹蜻蜓头盔', 'Helmet with a spinner'], neck: ['strap', '反光肩带', 'Reflective strap'], back: ['foodbox', '保温外卖箱', 'Delivery box'] }]],
    deer: [['forest', '森林精灵', 'Forest spirit', { hat: ['mushroom', '蘑菇帽', 'Mushroom hat'], neck: ['acorns', '橡果项链', 'Acorn necklace'], back: ['leafcloak', '树叶斗篷', 'Leaf cloak'] }],
      ['sleigh', '圣诞驯鹿', 'Christmas deer', { hat: ['antlers', '彩灯鹿角', 'Antlers with lights'], face: ['rednose', '红鼻子', 'Red nose'], neck: ['harness', '雪橇铃铛', 'Sleigh bells'], back: ['gifts', '礼物堆', 'Pile of gifts'] }],
      ['sakura', '樱花仙子', 'Blossom fairy', { hat: ['blossoms', '樱花枝冠', 'Crown of blossom'], neck: ['silkbow', '粉色丝带', 'Pink silk bow'], back: ['parasol', '花纸伞', 'Paper parasol'] }]],
    otter: [['diver', '潜水员', 'Diver', { face: ['divemask', '潜水镜', 'Diving mask'], neck: ['shells', '贝壳项链', 'Shell necklace'], back: ['airtank', '氧气瓶', 'Air tanks'] }],
      ['surf', '冲浪手', 'Surfer', { hat: ['visor', '花朵遮阳帽', 'Flower visor'], neck: ['lei', '花环', 'Flower lei'], back: ['surfboard', '冲浪板', 'Surfboard'] }],
      ['mermaid', '珊瑚公主', 'Coral princess', { hat: ['coral', '珊瑚冠', 'Coral crown'], neck: ['pearls', '珍珠项链', 'Pearl necklace'], back: ['scallop', '大扇贝', 'Giant scallop'] }]],
    hedgehog: [['rock', '摇滚明星', 'Rock star', { hat: ['mohawk', '彩虹鸡冠头', 'Rainbow mohawk'], face: ['starshades', '星星墨镜', 'Star glasses'], neck: ['studs', '铆钉项圈', 'Studded collar'], back: ['guitar', '电吉他', 'Electric guitar'] }],
      ['garden', '小园丁', 'Gardener', { hat: ['flowerpot', '花盆帽', 'Flowerpot hat'], neck: ['ladybirds', '瓢虫领巾', 'Ladybird scarf'], back: ['apples', '苹果筐', 'Basket of apples'] }],
      ['explorer', '小探险家', 'Explorer', { hat: ['pith', '探险帽', 'Explorer hat'], neck: ['lens', '放大镜', 'Magnifying glass'], back: ['mapbag', '地图和铲子', 'Maps and shovel'] }]],
    duckling: [['rain', '下雨天', 'Rainy day', { hat: ['rainhat', '黄雨帽', 'Rain hat'], neck: ['raincollar', '雨衣领', 'Raincoat collar'], back: ['umbrella', '小雨伞', 'Umbrella'] }],
      ['sailor', '小水手', 'Little sailor', { hat: ['sailorcap', '水手帽', 'Sailor cap'], neck: ['sailorcollar', '水手领', 'Sailor collar'], back: ['lifebuoy', '救生圈', 'Lifebuoy'] }],
      ['bee', '小蜜蜂', 'Little bee', { hat: ['feelers', '蜜蜂触角', 'Bee feelers'], neck: ['stripes', '条纹绒领', 'Striped fluffy collar'], back: ['beewings', '蜜蜂翅膀', 'Bee wings'] }]],
    penguin: [['gent', '小绅士', 'Little gentleman', { hat: ['bowler', '圆礼帽', 'Bowler hat'], face: ['moustache', '翘胡子', 'Moustache'], neck: ['watch', '金怀表', 'Pocket watch'] }],
      ['ski', '滑雪去', 'Ski trip', { hat: ['beanie', '绒球毛线帽', 'Pompom beanie'], face: ['goggles', '滑雪镜', 'Ski goggles'], back: ['skis', '滑雪板', 'Skis'] }],
      ['hockey', '冰球队员', 'Ice hockey player', { hat: ['icehelm', '冰球头盔', 'Hockey helmet'], neck: ['jersey', '条纹球衣领', 'Striped jersey collar'], back: ['sticks', '冰球杆', 'Hockey sticks'] }]],
    elephant: [['circus', '马戏团明星', 'Circus star', { hat: ['plume', '羽毛小帽', 'Plumed cap'], neck: ['ruff', '荷叶边领', 'Ruffled collar'], back: ['tassel', '流苏毯', 'Tasselled blanket'] }],
      ['parade', '花车巡游', 'Flower parade', { hat: ['jewel', '宝石额饰', 'Jewelled headpiece'], neck: ['marigold', '万寿菊花环', 'Marigold garland'], back: ['howdah', '小伞鞍座', 'Saddle with a parasol'] }],
      ['bath', '泡泡浴', 'Bubble bath', { hat: ['showercap', '浴帽', 'Shower cap'], neck: ['foam', '泡沫领', 'Foam collar'], back: ['bathset', '小黄鸭和浴刷', 'Rubber duck and brush'] }]],
    koala: [['school', '小学生', 'Schoolkid', { hat: ['schoolcap', '小黄帽', 'Yellow school cap'], neck: ['redscarf', '校服领结', 'School bow'], back: ['satchel', '皮书包', 'Leather satchel'] }],
      ['barista', '咖啡师', 'Barista', { hat: ['newsboy', '报童帽', 'Newsboy cap'], neck: ['apron', '围裙领', 'Apron bib'], back: ['coffee', '咖啡壶和杯子', 'Coffee pot and cups'] }],
      ['bookworm', '小书虫', 'Bookworm', { face: ['readers', '圆框眼镜', 'Reading glasses'], neck: ['knit', '毛线围巾', 'Knitted scarf'], back: ['books', '一摞书', 'Stack of books'] }]],
    kangaroo: [['hoop', '篮球明星', 'Basketball star', { hat: ['sweatband', '运动头带', 'Sweatband'], neck: ['whistle', '口哨', 'Whistle'], back: ['ballnet', '篮球网兜', 'Ball in a net'] }],
      ['ranger', '荒野向导', 'Outback guide', { hat: ['slouch', '软木塞帽', 'Hat with corks'], neck: ['tooth', '护身符', 'Lucky charm'], back: ['boomerang', '回旋镖和水壶', 'Boomerang and flask'] }],
      ['racer', '赛车手', 'Racing driver', { hat: ['racehelm', '赛车头盔', 'Racing helmet'], neck: ['checker', '格子旗围巾', 'Chequered scarf'], back: ['spoiler', '尾翼', 'Racing wing'] }]],
    squirrel: [['archer', '森林弓箭手', 'Forest archer', { hat: ['featherhat', '羽毛绿帽', 'Green feather hat'], neck: ['leafclasp', '叶子披领', 'Leaf clasp'], back: ['quiver', '弓和箭筒', 'Bow and quiver'] }],
      ['violin', '小提琴家', 'Violinist', { hat: ['wig', '白卷假发', 'Curly white wig'], neck: ['jabot', '蕾丝领', 'Lace jabot'], back: ['violin', '小提琴', 'Violin'] }],
      ['inventor', '发明家', 'Inventor', { hat: ['gearhat', '齿轮礼帽', 'Hat with gears'], face: ['brassgoggles', '黄铜护目镜', 'Brass goggles'], back: ['steampack', '蒸汽背包', 'Steam pack'] }]],
    calf: [['milk', '送奶工', 'Milk round', { hat: ['milkcap', '送奶帽', 'Milk cap'], neck: ['bigbell', '大牛铃', 'Big cowbell'], back: ['bottles', '牛奶瓶筐', 'Crate of milk bottles'] }],
      ['flamenco', '弗拉门戈', 'Flamenco dancer', { hat: ['rose', '玫瑰发梳', 'Rose and comb'], neck: ['ruffles', '红色荷叶领', 'Red ruffles'], back: ['fan', '大折扇', 'Giant fan'] }],
      ['unicorn', '独角兽', 'Unicorn', { hat: ['horn', '金色独角', 'Golden horn'], neck: ['rainbowmane', '彩虹鬃毛', 'Rainbow mane'], back: ['cloudwings', '云朵翅膀', 'Cloud wings'] }]],
    hamster: [['sunflower', '向日葵', 'Sunflower', { hat: ['petalring', '花瓣帽', 'Petal hat'], neck: ['leafring', '叶子领', 'Leaf collar'], back: ['seed', '大瓜子', 'Giant seed'] }],
      ['king', '小国王', 'Little king', { hat: ['tallcrown', '貂毛王冠', 'Crown with ermine'], neck: ['order', '勋章链', 'Royal chain'], back: ['mantle', '红丝绒披风', 'Red velvet mantle'] }],
      ['sushi', '小寿司', 'Little sushi', { hat: ['roe', '鱼子帽', 'Salmon roe hat'], neck: ['noriring', '海苔领', 'Seaweed collar'], back: ['prawn', '大虾寿司', 'Prawn topping'] }]],
  };
  /* a third set only where its models exist */
  TT.SET3 = ['croc', 'elephant', 'koala', 'kangaroo', 'squirrel', 'calf', 'hamster']; for (const k in S) if (!TT.SET3.includes(k)) S[k].length = 2;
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
