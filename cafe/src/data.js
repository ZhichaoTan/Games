/* data.js — 《巷口茶餐厅》完整游戏数据（代理A：数据与数值策划）
 * 结构与 data.sample.js 完全一致。只暴露 window.GAME_DATA。
 * 数值约定：
 *  - 口碑按「每位客人」结算（满意度 0.6~0.8 → 每客 +2~4 点），repStars 据此校准。
 *  - dailyGoals 的目标值 n = round(base + perDay*(day-1))；delivery 目标仅在外卖解锁后才应被抽到。
 *  - tables 升级最后一级从 6 直接到 8（扩建阁楼）。
 *  - 数值按「排队客人入座时耐心重置（排队单独计时）」模拟最顺；若入座沿用排队剩余耐心，前期生气客人明显增多，节奏慢约 3~5 天。
 *  - 客人 patience 按「同桌所有菜做完上桌」的时长设计（单人手做一道约 9~14 秒）。
 */
(function () {
  window.GAME_DATA = {
    config: {
      startMoney: 200,
      dayLength: 150,
      baseSpawnInterval: 16,
      startTables: 2, maxTables: 12,
      startMenuSlots: 4,
      rentPerDay: 30,
      repStars: [0, 60, 300, 700, 1400, 2800],
      delivery: { unlockStars: 2, unlockCost: 1200, platformFee: 0.15, baseInterval: 20, deadline: [70, 100], priceMul: 1.15,
        // rate = 该平台带来的额外订单速率（多个平台相加）；fee = 该平台抽成比例
        platforms: [
          { id: 'p1', name: '街坊外卖', icon: '🛵', cost: 0, stars: 2, rate: 1.0, fee: 0.15, desc: '开通外卖自带的第一个平台，送餐的都是隔离街的熟面孔。' },
          { id: 'p2', name: '港味速递', icon: '🚀', cost: 3000, stars: 3, rate: 0.8, fee: 0.18, desc: '主打写字楼午市，打工仔一键下单，十二点准时爆单。' },
          { id: 'p3', name: '飞毛腿', icon: '⚡', cost: 8000, stars: 4, rate: 0.8, fee: 0.2, desc: '骑手穿街过巷像一阵风，深夜宵夜单也接得住。' },
          { id: 'p4', name: '全城送', icon: '🌆', cost: 20000, stars: 5, rate: 1.0, fee: 0.2, desc: '覆盖全城的大平台，首页推荐位一挂，订单从四面八方涌来。' }
        ] },
      branch: { needStars: 4, managerCost: 8000, incomeShare: 0.55,
        managerLevels: [{ cost: 0, share: 0.55 }, { cost: 15000, share: 0.7 }, { cost: 40000, share: 0.85 }] },
      chainGoal: { branches: 5, capitalStars: 5 },
      titles: [
        { stars: 0, name: '巷口大排档' },
        { stars: 1, name: '街坊小馆' },
        { stars: 2, name: '人气茶餐厅' },
        { stars: 3, name: '排队名店' },
        { stars: 4, name: '米其林推介' },
        { stars: 5, name: '港岛传奇' }
      ],
      mastery: [0, 5, 15, 40, 100],
      staffNames: ['阿明', '阿珍', '肥仔', '阿May', '阿强', '细妹', '阿Ken', '文叔', '阿芬', '阿杰', '嘉欣', '阿伦',
        '阿玲', '阿豪', '阿思', '阿彬', '阿雯', '阿辉', '阿琪', '阿Sam', '华姐', '光叔', '阿Paul', '靓仔荣',
        '阿Joe', '阿诗', '肥妹', '阿坤', '阿Wing', '芳姐', '阿B', '德哥']
    },

    /* 开分店的大地图城市，按顺序解锁；priceMul 售价倍率 / spawnMul 客流倍率 / rentMul 房租倍率 */
    cities: [
      { id: 'hk', name: '香港·巷口', short: '香港', icon: '🏙️', desc: '一切开始的地方。霓虹招牌底下一张折凳、一壶奶茶，梦想从巷口起步。',
        priceMul: 1.0, spawnMul: 1.0, rentMul: 1.0, cost: 0, needBranches: 0 },
      { id: 'gz', name: '广州·西关', short: '广州', icon: '🏮', desc: '早茶之都。骑楼底下一盅两件，西关街坊最懂饮茶，也最会挑剔。',
        priceMul: 1.15, spawnMul: 1.15, rentMul: 1.5, cost: 25000, needBranches: 1 },
      { id: 'sz', name: '深圳·南山', short: '深圳', icon: '🌃', desc: '高楼灯火通宵不灭，加完班的潮汕老板们，深夜只想要一碗牛肉丸粿条。',
        priceMul: 1.3, spawnMul: 1.3, rentMul: 2, cost: 50000, needBranches: 2 },
      { id: 'sh', name: '上海·南京路', short: '上海', icon: '🗼', desc: '十里南京路霓虹闪烁，老克勒端着咖啡，也要尝一口浓油赤酱的本帮菜。',
        priceMul: 1.5, spawnMul: 1.45, rentMul: 3, cost: 90000, needBranches: 3 },
      { id: 'cd', name: '成都·春熙路', short: '成都', icon: '🐼', desc: '火锅香飘满街，巴适的成都人等得起、耍得开，嘴巴却被川味养得极刁。',
        priceMul: 1.45, spawnMul: 1.6, rentMul: 2.5, cost: 120000, needBranches: 4 },
      { id: 'bj', name: '北京·王府井', short: '北京', icon: '🏯', desc: '首都旗舰店——全国连锁的最后一站。红墙金瓦之下，把巷口的招牌挂上长安街。',
        priceMul: 1.8, spawnMul: 1.8, rentMul: 4, cost: 200000, needBranches: 5, capital: true }
    ],

    recipes: [
      /* ============ 初始解锁（2 食物 + 2 饮品） ============ */
      { id: 'pineapple_butter_bun', name: '菠萝油', icon: '🍞', kind: 'food', cuisine: '港式茶点', tier: 1,
        price: 16, cost: 5, chefTime: 6, equip: null, research: null,
        desc: '酥皮烫手，夹一大块冰牛油，咬下去冷热交融。',
        steps: [
          { type: 'bake', label: '翻焗菠萝包', duration: 3.5, window: 0.14, item: '🍞' },
          { type: 'sequence', label: '夹入冰牛油', items: ['🍞', '🧈', '🍞'], decoys: [], time: 8 }
        ] },
      { id: 'luncheon_egg_noodle', name: '餐蛋面', icon: '🍜', kind: 'food', cuisine: '面食粉面', tier: 1,
        price: 22, cost: 7, chefTime: 7, equip: null, research: null,
        desc: '出前一丁加煎午餐肉、太阳蛋，打工仔的灵魂早餐。',
        steps: [
          { type: 'timing', label: '煎太阳蛋', rounds: 1, speed: 1.0, zone: 0.22, perfect: 0.06 },
          { type: 'simmer', label: '滚出前一丁', duration: 3.5, zone: 0.3, drift: 0.8 }
        ] },
      { id: 'milk_tea', name: '港式奶茶', icon: '🧋', kind: 'drink', cuisine: '饮品', tier: 1,
        price: 14, cost: 4, chefTime: 5, equip: null, research: null,
        desc: '丝袜拉茶七次，撞入淡奶，茶香浓滑挂杯。',
        steps: [
          { type: 'swipe', label: '丝袜拉茶', pattern: ['up', 'down', 'up', 'down'], time: 6 },
          { type: 'pour', label: '撞入淡奶', target: 0.75, tolerance: 0.1, speed: 0.35, color: '#A0703F' }
        ] },
      { id: 'lemon_tea', name: '冻柠茶', icon: '🍋', kind: 'drink', cuisine: '饮品', tier: 1,
        price: 13, cost: 4, chefTime: 5, equip: null, research: null,
        desc: '红茶加满冰，柠檬捣到出油，一啖清醒。',
        steps: [
          { type: 'pour', label: '倒红茶', target: 0.6, tolerance: 0.1, speed: 0.35, color: '#C0712B' },
          { type: 'shake', label: '猛捣柠檬', count: 8, time: 4, item: '🍋' }
        ] },

      /* ============ 0 星研发（第 2~4 天买得起） ============ */
      { id: 'lemon_coke', name: '柠檬可乐', icon: '🥤', kind: 'drink', cuisine: '饮品', tier: 1,
        price: 13, cost: 4, chefTime: 5, equip: null, research: { cost: 100, stars: 0 },
        desc: '冰可乐加鲜柠檬片，冒着气泡的童年味道。',
        steps: [
          { type: 'pick', label: '夹冰块', target: '🧊', need: 3, decoys: ['🍬', '🧂'], time: 6, speed: 1 },
          { type: 'pour', label: '倒可乐', target: 0.8, tolerance: 0.1, speed: 0.4, color: '#3B1F12' }
        ] },
      { id: 'curry_fishball', name: '咖喱鱼蛋', icon: '🍢', kind: 'food', cuisine: '港式茶点', tier: 1,
        price: 14, cost: 4, chefTime: 5, equip: null, research: { cost: 120, stars: 0 },
        desc: '竹签串起弹牙鱼蛋，浸满辣咖喱汁，街头第一名。',
        steps: [
          { type: 'pick', label: '串鱼蛋', target: '🍢', need: 3, decoys: ['🍡', '🥚'], time: 6, speed: 1 },
          { type: 'simmer', label: '煮咖喱汁', duration: 4, zone: 0.3, drift: 0.8 }
        ] },
      { id: 'egg_waffle', name: '鸡蛋仔', icon: '🧇', kind: 'food', cuisine: '甜品糖水', tier: 1,
        price: 16, cost: 5, chefTime: 6, equip: null, research: { cost: 160, stars: 0 },
        desc: '外脆内软的一颗颗蛋香泡泡，边走边吃。',
        steps: [
          { type: 'shake', label: '打蛋浆', count: 10, time: 4, item: '🥚' },
          { type: 'pour', label: '倒蛋浆入模', target: 0.8, tolerance: 0.1, speed: 0.35, color: '#F2C14E' },
          { type: 'bake', label: '反转烘脆', duration: 3.5, window: 0.14, item: '🧇' }
        ] },
      { id: 'satay_beef_noodle', name: '沙嗲牛肉公仔面', icon: '🥘', kind: 'food', cuisine: '面食粉面', tier: 1,
        price: 24, cost: 7, chefTime: 7, equip: null, research: { cost: 180, stars: 0 },
        desc: '嫩牛肉片拌浓郁沙嗲酱，配一碗滑溜公仔面。',
        steps: [
          { type: 'chop', label: '切牛肉片', taps: 10, time: 5, item: '🥩' },
          { type: 'simmer', label: '滚公仔面', duration: 4, zone: 0.3, drift: 0.8 },
          { type: 'stir', label: '拌沙嗲酱', turns: 4, time: 6, item: '🥢' }
        ] },

      /* ============ 1 星 · 无设备 ============ */
      { id: 'ovaltine', name: '阿华田', icon: '🍫', kind: 'drink', cuisine: '饮品', tier: 1,
        price: 14, cost: 4, chefTime: 5, equip: null, research: { cost: 150, stars: 1 },
        desc: '麦芽香浓，热饮暖胃，冻饮解暑。',
        steps: [
          { type: 'stir', label: '搅开阿华田', turns: 4, time: 6, item: '🥄' },
          { type: 'pour', label: '冲热鲜奶', target: 0.8, tolerance: 0.1, speed: 0.35, color: '#8A5A3B' }
        ] },
      { id: 'salty_lemon_7up', name: '咸柠七', icon: '🧃', kind: 'drink', cuisine: '饮品', tier: 1,
        price: 15, cost: 5, chefTime: 5, equip: null, research: { cost: 180, stars: 1 },
        desc: '腌足一年的咸柠檬配七喜，喉咙痛就饮一杯。',
        steps: [
          { type: 'shake', label: '捣咸柠檬', count: 10, time: 4, item: '🍋' },
          { type: 'pick', label: '夹冰块', target: '🧊', need: 3, decoys: ['🧂', '🍬'], time: 6, speed: 1 },
          { type: 'pour', label: '倒七喜', target: 0.85, tolerance: 0.1, speed: 0.4, color: '#DDEFB5' }
        ] },
      { id: 'yangzhou_fried_rice', name: '扬州炒饭', icon: '🍚', kind: 'food', cuisine: '粤式小炒', tier: 2,
        price: 28, cost: 8, chefTime: 8, equip: null, research: { cost: 300, stars: 1 },
        desc: '叉烧粒、虾仁、蛋花，粒粒分明镬气足。',
        steps: [
          { type: 'chop', label: '切叉烧粒', taps: 13, time: 5, item: '🍖' },
          { type: 'stir', label: '猛火炒饭', turns: 5, time: 6, item: '🍳' },
          { type: 'swipe', label: '颠锅', pattern: ['up', 'down', 'up', 'down', 'up'], time: 6 },
          { type: 'timing', label: '兜匀收火', rounds: 1, speed: 1.2, zone: 0.19, perfect: 0.06 }
        ] },
      { id: 'beef_chow_fun', name: '干炒牛河', icon: '🍝', kind: 'food', cuisine: '粤式小炒', tier: 2,
        price: 34, cost: 10, chefTime: 9, equip: null, research: { cost: 420, stars: 1 },
        desc: '考师傅功力的一道菜：河粉不断、不油、有镬气。',
        steps: [
          { type: 'chop', label: '切牛肉', taps: 13, time: 5, item: '🥩' },
          { type: 'timing', label: '猛火滑牛', rounds: 1, speed: 1.25, zone: 0.18, perfect: 0.06 },
          { type: 'swipe', label: '颠锅炒河粉', pattern: ['up', 'left', 'up', 'right', 'up'], time: 6 },
          { type: 'stir', label: '落豉油兜匀', turns: 5, time: 6, item: '🥢' }
        ] },
      { id: 'soy_chow_mein', name: '豉油皇炒面', icon: '🥡', kind: 'food', cuisine: '粤式小炒', tier: 2,
        price: 26, cost: 8, chefTime: 8, equip: null, research: { cost: 280, stars: 1 },
        desc: '干身爽脆的全蛋面，豉油皇香气扑鼻，配芽菜韭黄。',
        steps: [
          { type: 'shake', label: '抖散面饼', count: 12, time: 4, item: '🍜' },
          { type: 'swipe', label: '猛火抛面', pattern: ['up', 'right', 'up', 'left', 'up'], time: 6 },
          { type: 'stir', label: '落豉油皇', turns: 5, time: 6, item: '🥢' }
        ] },
      { id: 'borscht', name: '罗宋汤', icon: '🍅', kind: 'food', cuisine: '焗饭西式', tier: 2,
        price: 24, cost: 7, chefTime: 8, equip: null, research: { cost: 280, stars: 1 },
        desc: '港式罗宋汤：番茄椰菜牛肉，酸甜开胃，餐汤之王。',
        steps: [
          { type: 'chop', label: '切番茄椰菜', taps: 12, time: 5, item: '🍅' },
          { type: 'stir', label: '炒香牛肉', turns: 5, time: 6, item: '🥄' },
          { type: 'simmer', label: '慢火熬汤', duration: 5, zone: 0.26, drift: 1 }
        ] },
      { id: 'wonton_noodle', name: '云吞面', icon: '🥟', kind: 'food', cuisine: '面食粉面', tier: 2,
        price: 30, cost: 9, chefTime: 9, equip: null, research: { cost: 350, stars: 1 },
        desc: '竹升面爽口弹牙，鲜虾云吞拖着金鱼尾。',
        steps: [
          { type: 'sequence', label: '包鲜虾云吞', items: ['🫓', '🦐', '🥩', '🫓'], decoys: ['🥕'], time: 8 },
          { type: 'swipe', label: '竹升压面', pattern: ['down', 'down', 'up', 'down', 'up'], time: 6 },
          { type: 'simmer', label: '滚云吞', duration: 5, zone: 0.26, drift: 1 }
        ] },
      { id: 'cart_noodle', name: '车仔面', icon: '🍲', kind: 'food', cuisine: '面食粉面', tier: 2,
        price: 32, cost: 10, chefTime: 9, equip: null, research: { cost: 380, stars: 1 },
        desc: '自选配料：鱼蛋、猪皮、萝卜、红肠，一碗装尽街头。',
        steps: [
          { type: 'sequence', label: '揀车仔配料', items: ['🍜', '🍢', '🥬', '🌭'], decoys: ['🍋'], time: 8 },
          { type: 'simmer', label: '滚汤底', duration: 5, zone: 0.26, drift: 1 },
          { type: 'pour', label: '淋咖喱汁', target: 0.55, tolerance: 0.08, speed: 0.4, color: '#C9822B' }
        ] },
      { id: 'red_bean_ice', name: '红豆冰', icon: '🍧', kind: 'drink', cuisine: '饮品', tier: 2,
        price: 24, cost: 7, chefTime: 7, equip: null, research: { cost: 320, stars: 1 },
        desc: '软糯红豆铺底，碎冰上淋淡奶，夏天必点。',
        steps: [
          { type: 'pick', label: '舀红豆', target: '🫘', need: 4, decoys: ['🫛', '🍇', '🧊'], time: 6, speed: 1.15 },
          { type: 'stir', label: '拌碎冰', turns: 4, time: 5, item: '🥄' },
          { type: 'pour', label: '淋淡奶', target: 0.7, tolerance: 0.08, speed: 0.4, color: '#F3E6D0' }
        ] },
      { id: 'double_skin_milk', name: '双皮奶', icon: '🍮', kind: 'food', cuisine: '甜品糖水', tier: 2,
        price: 24, cost: 7, chefTime: 8, equip: null, research: { cost: 300, stars: 1 },
        desc: '两层奶皮，嫩滑如丝，一匙下去微微颤动。',
        steps: [
          { type: 'simmer', label: '温火煮奶', duration: 5, zone: 0.26, drift: 1 },
          { type: 'pour', label: '回倒奶皮', target: 0.7, tolerance: 0.08, speed: 0.4, color: '#FFF6E0' },
          { type: 'bake', label: '隔水炖', duration: 4, window: 0.12, item: '🍮' }
        ] },

      /* ============ 蒸笼 steamer ============ */
      { id: 'har_gow', name: '虾饺', icon: '🦐', kind: 'food', cuisine: '港式茶点', tier: 2,
        price: 30, cost: 9, chefTime: 9, equip: 'steamer', research: { cost: 380, stars: 1 },
        desc: '水晶皮透出粉红虾仁，十三道褶子是师傅的骄傲。',
        steps: [
          { type: 'pick', label: '挑鲜虾仁', target: '🦐', need: 4, decoys: ['🦑', '🐚', '🦀'], time: 6, speed: 1.15 },
          { type: 'sequence', label: '捏十三褶', items: ['🫓', '🦐', '🥒', '🫓'], decoys: ['🥩'], time: 8 },
          { type: 'bake', label: '猛火蒸', duration: 4, window: 0.12, item: '🥟' }
        ] },
      { id: 'siu_mai', name: '烧卖', icon: '🥟', kind: 'food', cuisine: '港式茶点', tier: 2,
        price: 26, cost: 8, chefTime: 8, equip: 'steamer', research: { cost: 320, stars: 1 },
        desc: '猪肉鲜虾馅料饱满，顶上一点蟹子橙。',
        steps: [
          { type: 'chop', label: '剁猪肉馅', taps: 13, time: 5, item: '🥩' },
          { type: 'sequence', label: '捏烧卖', items: ['🫓', '🥩', '🦐', '🥕'], decoys: ['🍋'], time: 8 },
          { type: 'bake', label: '大火蒸', duration: 4, window: 0.12, item: '🥟' }
        ] },
      { id: 'rice_roll', name: '肠粉', icon: '🍥', kind: 'food', cuisine: '港式茶点', tier: 2,
        price: 24, cost: 7, chefTime: 8, equip: 'steamer', research: { cost: 300, stars: 1 },
        desc: '米浆薄如纸，卷起滑嫩肠粉，淋上甜豉油。',
        steps: [
          { type: 'pour', label: '倒米浆', target: 0.3, tolerance: 0.08, speed: 0.3, color: '#F4F1E8' },
          { type: 'bake', label: '蒸肠粉', duration: 3.5, window: 0.12, item: '🍥' },
          { type: 'swipe', label: '铲起卷肠', pattern: ['right', 'down', 'right', 'down', 'right'], time: 6 }
        ] },
      { id: 'char_siu_bao', name: '叉烧包', icon: '🥯', kind: 'food', cuisine: '港式茶点', tier: 2,
        price: 26, cost: 8, chefTime: 9, equip: 'steamer', research: { cost: 450, stars: 2 },
        desc: '包顶蒸到裂开笑口，露出蜜汁叉烧馅。',
        steps: [
          { type: 'shake', label: '搓面团', count: 12, time: 4, item: '🫓' },
          { type: 'sequence', label: '包叉烧馅', items: ['🫓', '🍖', '🧅', '🫓'], decoys: ['🍋'], time: 8 },
          { type: 'bake', label: '蒸至爆口', duration: 4, window: 0.12, item: '🥯' }
        ] },
      { id: 'custard_bun', name: '流沙包', icon: '🌕', kind: 'food', cuisine: '港式茶点', tier: 3,
        price: 36, cost: 11, chefTime: 11, equip: 'steamer', research: { cost: 750, stars: 3 },
        desc: '掰开一刻，咸蛋黄奶黄像熔岩一样流出来。',
        steps: [
          { type: 'simmer', label: '炒咸蛋黄馅', duration: 6, zone: 0.22, drift: 1.2 },
          { type: 'shake', label: '搓面团', count: 14, time: 4, item: '🫓' },
          { type: 'sequence', label: '包流沙馅', items: ['🫓', '🥚', '🧈', '🥛', '🫓'], decoys: ['🍖', '🥕'], time: 8 },
          { type: 'bake', label: '蒸至松软', duration: 4.5, window: 0.1, item: '🌕' }
        ] },

      /* ============ 烧味 ============ */
      { id: 'char_siu_rice', name: '叉烧饭', icon: '🍖', kind: 'food', cuisine: '烧味', tier: 2,
        price: 34, cost: 10, chefTime: 9, equip: 'roaster', research: { cost: 450, stars: 1 },
        desc: '半肥瘦蜜汁叉烧，边位微焦，配油菜和溏心蛋。',
        steps: [
          { type: 'bake', label: '明炉烧叉烧', duration: 4, window: 0.12, item: '🍖' },
          { type: 'timing', label: '扫蜜糖', rounds: 1, speed: 1.2, zone: 0.19, perfect: 0.06 },
          { type: 'chop', label: '斩件', taps: 14, time: 5, item: '🍖' },
          { type: 'sequence', label: '摆盘', items: ['🍚', '🍖', '🥬', '🥚'], decoys: ['🍋'], time: 8 }
        ] },
      { id: 'poached_chicken', name: '白切鸡', icon: '🐔', kind: 'food', cuisine: '烧味', tier: 2,
        price: 36, cost: 11, chefTime: 10, equip: null, research: { cost: 450, stars: 2 },
        desc: '虾眼水浸熟，过冰水皮爽肉滑，蘸姜葱蓉。',
        steps: [
          { type: 'simmer', label: '虾眼水浸鸡', duration: 5, zone: 0.25, drift: 1 },
          { type: 'pick', label: '浸冰水', target: '🧊', need: 4, decoys: ['🧂', '🥚', '🍬'], time: 6, speed: 1.15 },
          { type: 'chop', label: '斩件', taps: 14, time: 5, item: '🍗' },
          { type: 'shake', label: '舂姜葱蓉', count: 12, time: 4, item: '🧄' }
        ] },
      { id: 'roast_goose_lai_fun', name: '烧鹅濑粉', icon: '🦢', kind: 'food', cuisine: '烧味', tier: 3,
        price: 44, cost: 13, chefTime: 12, equip: 'roaster', research: { cost: 850, stars: 2 },
        desc: '挂炉烧鹅皮脆油香，配一碗滑溜濑粉上汤。',
        steps: [
          { type: 'bake', label: '挂炉烧鹅', duration: 4.5, window: 0.1, item: '🍗' },
          { type: 'chop', label: '斩烧鹅', taps: 16, time: 6, item: '🍗' },
          { type: 'simmer', label: '滚濑粉', duration: 5, zone: 0.22, drift: 1.2 },
          { type: 'pour', label: '淋上汤', target: 0.65, tolerance: 0.07, speed: 0.45, color: '#E3B96A' }
        ] },
      { id: 'crispy_roast_pork', name: '脆皮烧肉饭', icon: '🥓', kind: 'food', cuisine: '烧味', tier: 3,
        price: 46, cost: 14, chefTime: 12, equip: 'roaster', research: { cost: 950, stars: 3 },
        desc: '猪皮爆成一粒粒金黄气泡，一咬咔嚓作响。',
        steps: [
          { type: 'chop', label: '松针扎皮', taps: 16, time: 6, item: '🥓' },
          { type: 'bake', label: '烧至起泡', duration: 4.5, window: 0.1, item: '🥓' },
          { type: 'timing', label: '猛火爆皮', rounds: 2, speed: 1.45, zone: 0.16, perfect: 0.05 },
          { type: 'swipe', label: '切件', pattern: ['down', 'down', 'down', 'right', 'down', 'down'], time: 6 }
        ] },
      { id: 'bbq_combo_rice', name: '烧味双拼饭', icon: '🍱', kind: 'food', cuisine: '烧味', tier: 4,
        price: 62, cost: 19, chefTime: 14, equip: 'roaster', research: { cost: 1600, stars: 4 },
        desc: '叉烧拼烧鹅，一次满足两个愿望，淋上秘制豉油。',
        steps: [
          { type: 'bake', label: '双炉同烧', duration: 5, window: 0.08, item: '🍖' },
          { type: 'timing', label: '扫蜜汁', rounds: 2, speed: 1.7, zone: 0.13, perfect: 0.04 },
          { type: 'chop', label: '斩双拼', taps: 20, time: 7, item: '🍗' },
          { type: 'sequence', label: '砌双拼', items: ['🍚', '🍖', '🍗', '🥬', '🥚', '🥢'], decoys: ['🍋', '🥕', '🍤'], time: 8 },
          { type: 'pour', label: '淋豉油', target: 0.35, tolerance: 0.06, speed: 0.5, color: '#3A2314' }
        ] },
      { id: 'roast_suckling_pig', name: '金牌乳猪拼盘', icon: '🐖', kind: 'food', cuisine: '烧味', tier: 4,
        price: 98, cost: 32, chefTime: 16, equip: 'roaster', research: { cost: 3000, stars: 5 },
        desc: '炭火转叉三小时，皮如玻璃薄脆，镇店之宝。',
        steps: [
          { type: 'shake', label: '抹五香盐', count: 16, time: 5, item: '🧂' },
          { type: 'bake', label: '炭火烧乳猪', duration: 5, window: 0.08, item: '🐖' },
          { type: 'timing', label: '转叉烤皮', rounds: 3, speed: 1.8, zone: 0.12, perfect: 0.04 },
          { type: 'chop', label: '片皮斩件', taps: 20, time: 7, item: '🐖' },
          { type: 'sequence', label: '砌拼盘', items: ['🐖', '🥒', '🍞', '🥢', '🌶️', '🍋'], decoys: ['🍤', '🥕', '🧅'], time: 8 }
        ] },

      /* ============ 深炸炉 fryer ============ */
      { id: 'french_toast', name: '西多士', icon: '🥪', kind: 'food', cuisine: '港式茶点', tier: 2,
        price: 26, cost: 8, chefTime: 8, equip: 'fryer', research: { cost: 320, stars: 1 },
        desc: '花生酱夹心，蛋浆炸至金黄，牛油糖浆淋满。',
        steps: [
          { type: 'sequence', label: '夹花生酱', items: ['🍞', '🥜', '🍞', '🧈'], decoys: ['🍓'], time: 8 },
          { type: 'shake', label: '蘸满蛋浆', count: 12, time: 4, item: '🥚' },
          { type: 'timing', label: '落镬炸', rounds: 1, speed: 1.2, zone: 0.19, perfect: 0.06 },
          { type: 'pour', label: '淋糖浆', target: 0.4, tolerance: 0.08, speed: 0.4, color: '#D98E04' }
        ] },
      { id: 'pork_chop_bun', name: '猪扒包', icon: '🍔', kind: 'food', cuisine: '焗饭西式', tier: 2,
        price: 28, cost: 8, chefTime: 9, equip: 'fryer', research: { cost: 380, stars: 1 },
        desc: '炸猪扒夹进脆皮猪仔包，澳门街头名物。',
        steps: [
          { type: 'chop', label: '拍松猪扒', taps: 14, time: 5, item: '🥩' },
          { type: 'timing', label: '炸猪扒', rounds: 1, speed: 1.25, zone: 0.18, perfect: 0.06 },
          { type: 'sequence', label: '夹入猪仔包', items: ['🥖', '🥬', '🥩', '🥖'], decoys: ['🍅'], time: 8 }
        ] },
      { id: 'fried_chicken_wings', name: '炸鸡翼', icon: '🍗', kind: 'food', cuisine: '焗饭西式', tier: 2,
        price: 30, cost: 9, chefTime: 9, equip: 'fryer', research: { cost: 420, stars: 2 },
        desc: '蜜糖腌过夜的鸡中翼，外皮香脆咸甜。',
        steps: [
          { type: 'shake', label: '腌鸡翼', count: 12, time: 4, item: '🍗' },
          { type: 'pick', label: '拣鸡中翼', target: '🍗', need: 4, decoys: ['🦴', '🥩', '🍖'], time: 6, speed: 1.2 },
          { type: 'timing', label: '炸至金黄', rounds: 1, speed: 1.3, zone: 0.18, perfect: 0.06 }
        ] },
      { id: 'salt_pepper_squid', name: '椒盐鲜鱿', icon: '🦑', kind: 'food', cuisine: '粤式小炒', tier: 3,
        price: 42, cost: 13, chefTime: 11, equip: 'fryer', research: { cost: 750, stars: 2 },
        desc: '鲜鱿拍粉炸脆，椒盐蒜蓉辣椒爆香，送啤酒一流。',
        steps: [
          { type: 'chop', label: '切鱿鱼圈', taps: 16, time: 6, item: '🦑' },
          { type: 'shake', label: '拍干粉', count: 14, time: 4, item: '🦑' },
          { type: 'timing', label: '猛油炸', rounds: 1, speed: 1.45, zone: 0.16, perfect: 0.05 },
          { type: 'stir', label: '椒盐爆香', turns: 6, time: 6, item: '🌶️' }
        ] },

      /* ============ 焗炉 oven ============ */
      { id: 'egg_tart', name: '蛋挞', icon: '🥧', kind: 'food', cuisine: '港式茶点', tier: 2,
        price: 24, cost: 7, chefTime: 8, equip: 'oven', research: { cost: 480, stars: 2 },
        desc: '牛油挞皮酥到掉渣，蛋浆嫩滑微微颤。',
        steps: [
          { type: 'shake', label: '搓牛油挞皮', count: 12, time: 4, item: '🧈' },
          { type: 'pour', label: '倒蛋浆', target: 0.85, tolerance: 0.08, speed: 0.4, color: '#F6D365' },
          { type: 'bake', label: '焗至微焦', duration: 4, window: 0.12, item: '🥧' }
        ] },
      { id: 'baked_pork_chop_rice', name: '焗猪扒饭', icon: '🧀', kind: 'food', cuisine: '焗饭西式', tier: 3,
        price: 46, cost: 14, chefTime: 12, equip: 'oven', research: { cost: 900, stars: 2 },
        desc: '蛋炒饭铺底，厚切猪扒淋茄汁，芝士焗到拉丝。',
        steps: [
          { type: 'chop', label: '拍松猪扒', taps: 16, time: 6, item: '🥩' },
          { type: 'timing', label: '煎猪扒', rounds: 1, speed: 1.45, zone: 0.16, perfect: 0.05 },
          { type: 'pour', label: '淋茄汁', target: 0.6, tolerance: 0.07, speed: 0.45, color: '#C8331E' },
          { type: 'bake', label: '焗芝士', duration: 4.5, window: 0.1, item: '🧀' }
        ] },
      { id: 'portuguese_chicken_rice', name: '葡国鸡饭', icon: '🍛', kind: 'food', cuisine: '焗饭西式', tier: 3,
        price: 48, cost: 15, chefTime: 12, equip: 'oven', research: { cost: 1000, stars: 3 },
        desc: '椰香咖喱葡汁包住鸡件薯仔，焗到表面金黄。',
        steps: [
          { type: 'chop', label: '切鸡件薯仔', taps: 16, time: 6, item: '🍗' },
          { type: 'stir', label: '炒香鸡件', turns: 6, time: 6, item: '🍳' },
          { type: 'pour', label: '淋葡汁', target: 0.7, tolerance: 0.07, speed: 0.45, color: '#E9B94A' },
          { type: 'bake', label: '焗至起色', duration: 4.5, window: 0.1, item: '🍛' }
        ] },
      { id: 'lobster_yi_mein', name: '芝士焗龙虾伊面', icon: '🦞', kind: 'food', cuisine: '焗饭西式', tier: 4,
        price: 92, cost: 30, chefTime: 16, equip: 'oven', research: { cost: 2800, stars: 5 },
        desc: '原只龙虾配伊面，芝士汁焗到起泡，宴客压轴。',
        steps: [
          { type: 'pick', label: '挑生猛龙虾', target: '🦞', need: 5, decoys: ['🦀', '🦐', '🦑', '🐚'], time: 6, speed: 1.5 },
          { type: 'chop', label: '斩龙虾', taps: 20, time: 7, item: '🦞' },
          { type: 'swipe', label: '颠锅兜伊面', pattern: ['up', 'left', 'down', 'right', 'up', 'right', 'down', 'left'], time: 7 },
          { type: 'simmer', label: '煮芝士汁', duration: 6, zone: 0.2, drift: 1.4 },
          { type: 'bake', label: '焗至拉丝', duration: 5, window: 0.08, item: '🧀' }
        ] },

      /* ============ 高阶小炒 ============ */
      { id: 'typhoon_crab', name: '避风塘炒蟹', icon: '🦀', kind: 'food', cuisine: '粤式小炒', tier: 4,
        price: 78, cost: 25, chefTime: 15, equip: null, research: { cost: 2000, stars: 4 },
        desc: '金黄蒜酥盖满肉蟹，渔家避风塘的豪气。',
        steps: [
          { type: 'pick', label: '挑肉蟹', target: '🦀', need: 5, decoys: ['🦞', '🦐', '🐚', '🪨'], time: 6, speed: 1.5 },
          { type: 'chop', label: '斩蟹件', taps: 18, time: 6, item: '🦀' },
          { type: 'timing', label: '走油', rounds: 2, speed: 1.7, zone: 0.13, perfect: 0.04 },
          { type: 'stir', label: '爆炒蒜酥', turns: 7, time: 7, item: '🧄' },
          { type: 'swipe', label: '猛火颠锅', pattern: ['up', 'up', 'left', 'up', 'right', 'up', 'down'], time: 7 }
        ] },

      /* ============ 咖啡机 coffee ============ */
      { id: 'yuenyeung', name: '鸳鸯', icon: '🫖', kind: 'drink', cuisine: '饮品', tier: 2,
        price: 26, cost: 8, chefTime: 7, equip: 'coffee', research: { cost: 400, stars: 2 },
        desc: '三分咖啡七分奶茶，香港独有的混血滋味。',
        steps: [
          { type: 'pour', label: '萃取咖啡', target: 0.35, tolerance: 0.08, speed: 0.4, color: '#3E2415' },
          { type: 'swipe', label: '拉奶茶', pattern: ['up', 'down', 'up', 'down', 'up'], time: 6 },
          { type: 'pour', label: '撞入奶茶', target: 0.8, tolerance: 0.08, speed: 0.4, color: '#8B5A2B' }
        ] },
      { id: 'iced_coffee', name: '港式冻啡', icon: '☕', kind: 'drink', cuisine: '饮品', tier: 2,
        price: 24, cost: 7, chefTime: 7, equip: 'coffee', research: { cost: 350, stars: 2 },
        desc: '浓咖啡加糖水冰块，下午三点半提神必备。',
        steps: [
          { type: 'timing', label: '萃取浓缩', rounds: 1, speed: 1.2, zone: 0.19, perfect: 0.06 },
          { type: 'pick', label: '加冰块', target: '🧊', need: 4, decoys: ['🍬', '🥚', '🧂'], time: 6, speed: 1.15 },
          { type: 'stir', label: '搅匀糖水', turns: 4, time: 5, item: '🥄' }
        ] },
      { id: 'foam_latte', name: '泡沫拿铁', icon: '🥛', kind: 'drink', cuisine: '饮品', tier: 3,
        price: 36, cost: 11, chefTime: 10, equip: 'coffee', research: { cost: 800, stars: 3 },
        desc: '绵密奶泡拉出一片叶子，茶餐厅也玩得起花样。',
        steps: [
          { type: 'timing', label: '萃取浓缩', rounds: 1, speed: 1.4, zone: 0.16, perfect: 0.05 },
          { type: 'shake', label: '打奶泡', count: 14, time: 4, item: '🥛' },
          { type: 'pour', label: '拉花', target: 0.9, tolerance: 0.07, speed: 0.45, color: '#E9D8C0' }
        ] },
      { id: 'tiramisu', name: '提拉米苏', icon: '🍰', kind: 'food', cuisine: '甜品糖水', tier: 3,
        price: 42, cost: 13, chefTime: 11, equip: 'coffee', research: { cost: 900, stars: 3 },
        desc: '手指饼浸透浓咖啡，一层层叠上芝士，撒满可可。',
        steps: [
          { type: 'pour', label: '浸咖啡手指饼', target: 0.5, tolerance: 0.07, speed: 0.45, color: '#4A2C17' },
          { type: 'shake', label: '打芝士糊', count: 14, time: 4, item: '🧀' },
          { type: 'sequence', label: '层层叠', items: ['🍪', '🧀', '🍪', '🧀', '🍫'], decoys: ['🍓', '🥜'], time: 8 },
          { type: 'pick', label: '撒可可粉', target: '🍫', need: 5, decoys: ['🧂', '🌶️', '🍬', '🥜'], time: 6, speed: 1.3 }
        ] },

      /* ============ 糖水饮品（无设备） ============ */
      { id: 'mango_pomelo', name: '杨枝甘露', icon: '🥭', kind: 'drink', cuisine: '饮品', tier: 3,
        price: 38, cost: 12, chefTime: 10, equip: null, research: { cost: 650, stars: 2 },
        desc: '芒果、柚子粒、西米、椰浆，一杯装下整个夏天。',
        steps: [
          { type: 'chop', label: '切芒果粒', taps: 15, time: 6, item: '🥭' },
          { type: 'pick', label: '拆柚子肉', target: '🍊', need: 5, decoys: ['🍋', '🍑', '🍅', '🥕'], time: 6, speed: 1.3 },
          { type: 'pour', label: '加椰浆', target: 0.75, tolerance: 0.07, speed: 0.45, color: '#FFD35C' },
          { type: 'stir', label: '拌西米露', turns: 5, time: 6, item: '🥄' }
        ] },

      /* ============ 雪糕机 icecream ============ */
      { id: 'mango_smoothie', name: '芒果沙冰', icon: '🍹', kind: 'drink', cuisine: '饮品', tier: 3,
        price: 36, cost: 11, chefTime: 10, equip: 'icecream', research: { cost: 800, stars: 3 },
        desc: '新鲜芒果打成绵密沙冰，顶上一球雪糕。',
        steps: [
          { type: 'chop', label: '切芒果', taps: 15, time: 6, item: '🥭' },
          { type: 'shake', label: '打沙冰', count: 16, time: 5, item: '🧊' },
          { type: 'pour', label: '倒入杯', target: 0.85, tolerance: 0.07, speed: 0.45, color: '#FFB627' }
        ] },
      { id: 'chocolate_sundae', name: '朱古力新地', icon: '🍨', kind: 'food', cuisine: '甜品糖水', tier: 2,
        price: 28, cost: 8, chefTime: 8, equip: 'icecream', research: { cost: 550, stars: 3 },
        desc: '软雪糕淋上热朱古力酱，撒花生碎，顶一粒车厘子。',
        steps: [
          { type: 'simmer', label: '煮朱古力酱', duration: 5, zone: 0.25, drift: 1 },
          { type: 'pour', label: '唧雪糕', target: 0.75, tolerance: 0.08, speed: 0.4, color: '#FFF8EC' },
          { type: 'sequence', label: '装饰', items: ['🍨', '🍫', '🥜', '🍒'], decoys: ['🧂'], time: 8 }
        ] },
      { id: 'icecream_egg_waffle', name: '雪糕鸡蛋仔', icon: '🍦', kind: 'food', cuisine: '甜品糖水', tier: 3,
        price: 42, cost: 13, chefTime: 12, equip: 'icecream', research: { cost: 1400, stars: 4 },
        desc: '热辣辣鸡蛋仔卷成甜筒，塞满雪糕水果，冰火两重天。',
        steps: [
          { type: 'shake', label: '打蛋浆', count: 14, time: 4, item: '🥚' },
          { type: 'pour', label: '倒蛋浆', target: 0.8, tolerance: 0.07, speed: 0.45, color: '#F2C14E' },
          { type: 'bake', label: '烘至外脆', duration: 4.5, window: 0.1, item: '🧇' },
          { type: 'sequence', label: '卷雪糕筒', items: ['🧇', '🍦', '🍓', '🍫', '🍪'], decoys: ['🧂', '🥕'], time: 8 }
        ] },

      /* ================================================================
       * 分店地方菜（region = 城市 id，只在对应分店研发/上架）
       * ================================================================ */

      /* ============ 广州·西关 · 广府早茶 ============ */
      { id: 'gz_boat_congee', name: '艇仔粥', icon: '🥣', kind: 'food', cuisine: '广府早茶', region: 'gz', tier: 2,
        price: 40, cost: 12, chefTime: 9, equip: null, research: { cost: 1500, stars: 0 },
        desc: '荔枝湾艇家的老味道：鱼片、鱿鱼丝、花生、蛋丝，一碗滚烫生滚粥。',
        steps: [
          { type: 'chop', label: '切鱼片', taps: 13, time: 5, item: '🐟' },
          { type: 'simmer', label: '生滚白粥', duration: 5, zone: 0.26, drift: 1 },
          { type: 'sequence', label: '撒艇仔配料', items: ['🐟', '🦑', '🥜', '🥚'], decoys: ['🍋'], time: 8 }
        ] },
      { id: 'gz_chrysanthemum_puer', name: '菊普茶', icon: '🌼', kind: 'drink', cuisine: '广府早茶', region: 'gz', tier: 2,
        price: 34, cost: 9, chefTime: 7, equip: null, research: { cost: 1600, stars: 0 },
        desc: '陈年普洱配几朵杭白菊，西关阿伯一盅两件，由朝饮到晏。',
        steps: [
          { type: 'pick', label: '放杭白菊', target: '🌼', need: 4, decoys: ['🌻', '🍂', '🌸'], time: 6, speed: 1.15 },
          { type: 'timing', label: '洗茶焗茶', rounds: 1, speed: 1.2, zone: 0.19, perfect: 0.06 },
          { type: 'pour', label: '斟茶', target: 0.8, tolerance: 0.08, speed: 0.4, color: '#6B3410' }
        ] },
      { id: 'gz_ginger_milk', name: '姜撞奶', icon: '🥛', kind: 'food', cuisine: '广府早茶', region: 'gz', tier: 2,
        price: 36, cost: 10, chefTime: 8, equip: null, research: { cost: 2000, stars: 1 },
        desc: '老姜汁静候碗底，热奶高高一撞即凝，辛甜交织，番禺人的温柔。',
        steps: [
          { type: 'shake', label: '磨老姜汁', count: 12, time: 4, item: '🧄' },
          { type: 'simmer', label: '煮奶至七成热', duration: 5, zone: 0.24, drift: 1 },
          { type: 'pour', label: '高位撞奶', target: 0.75, tolerance: 0.08, speed: 0.42, color: '#FFF4DC' }
        ] },
      { id: 'gz_white_cloud_trotters', name: '白云猪手', icon: '🐷', kind: 'food', cuisine: '广府早茶', region: 'gz', tier: 3,
        price: 60, cost: 17, chefTime: 12, equip: null, research: { cost: 2800, stars: 2 },
        desc: '猪手煲熟过山泉冷水一夜，再浸糖醋汁，爽脆不腻，白云山的传说。',
        steps: [
          { type: 'chop', label: '斩猪手', taps: 16, time: 6, item: '🍖' },
          { type: 'simmer', label: '滚煲猪手', duration: 6, zone: 0.22, drift: 1.2 },
          { type: 'pick', label: '过山泉冷河', target: '🧊', need: 5, decoys: ['🧂', '🥚', '🍬', '🪨'], time: 6, speed: 1.3 },
          { type: 'pour', label: '浸糖醋汁', target: 0.65, tolerance: 0.07, speed: 0.45, color: '#D8A34A' }
        ] },
      { id: 'gz_black_bean_feet', name: '豉汁凤爪', icon: '🐓', kind: 'food', cuisine: '广府早茶', region: 'gz', tier: 3,
        price: 56, cost: 16, chefTime: 11, equip: 'steamer', research: { cost: 3500, stars: 2 },
        desc: '凤爪先炸后泡再蒸，虎皮起皱，豉汁入骨，一啜即脱骨。',
        steps: [
          { type: 'timing', label: '炸至虎皮', rounds: 1, speed: 1.45, zone: 0.16, perfect: 0.05 },
          { type: 'pick', label: '挑阳江豆豉', target: '🫘', need: 5, decoys: ['🫛', '🍇', '🧂', '🌰'], time: 6, speed: 1.3 },
          { type: 'stir', label: '拌豉汁', turns: 6, time: 6, item: '🥢' },
          { type: 'bake', label: '猛火蒸', duration: 4.5, window: 0.1, item: '🐓' }
        ] },

      /* ============ 深圳·南山 · 潮汕风味 ============ */
      { id: 'sz_beefball_kway', name: '牛肉丸粿条', icon: '🍜', kind: 'food', cuisine: '潮汕风味', region: 'sz', tier: 2,
        price: 44, cost: 14, chefTime: 9, equip: null, research: { cost: 2500, stars: 1 },
        desc: '两把铁锤轮流捶足半个钟，牛肉丸掉在地上都会弹起来。',
        steps: [
          { type: 'chop', label: '切鲜牛肉', taps: 13, time: 5, item: '🥩' },
          { type: 'shake', label: '铁锤捶肉浆', count: 14, time: 4, item: '🔨' },
          { type: 'simmer', label: '浸熟牛肉丸', duration: 5, zone: 0.26, drift: 1 },
          { type: 'pour', label: '冲牛骨汤', target: 0.7, tolerance: 0.08, speed: 0.4, color: '#E8C98A' }
        ] },
      { id: 'sz_duck_lemon_tea', name: '鸭屎香柠檬茶', icon: '🧉', kind: 'drink', cuisine: '潮汕风味', region: 'sz', tier: 2,
        price: 38, cost: 10, chefTime: 7, equip: null, research: { cost: 2600, stars: 1 },
        desc: '凤凰单丛鸭屎香，兰花香气直冲脑门，暴打香水柠檬，一口回甘。',
        steps: [
          { type: 'shake', label: '暴打香水柠檬', count: 14, time: 4, item: '🍋' },
          { type: 'pick', label: '加冰', target: '🧊', need: 4, decoys: ['🍬', '🧂', '🥚'], time: 6, speed: 1.15 },
          { type: 'pour', label: '冲单丛茶', target: 0.8, tolerance: 0.08, speed: 0.42, color: '#D9A441' }
        ] },
      { id: 'sz_taro_sand', name: '反沙芋', icon: '🍠', kind: 'food', cuisine: '潮汕风味', region: 'sz', tier: 2,
        price: 40, cost: 11, chefTime: 9, equip: null, research: { cost: 3000, stars: 1 },
        desc: '芋头条炸透，糖浆炒到翻沙挂霜，外面雪白起沙，里面粉糯。',
        steps: [
          { type: 'chop', label: '切芋头条', taps: 14, time: 5, item: '🍠' },
          { type: 'timing', label: '炸芋条', rounds: 1, speed: 1.25, zone: 0.18, perfect: 0.06 },
          { type: 'stir', label: '糖浆翻沙', turns: 6, time: 6, item: '🥄' }
        ] },
      { id: 'sz_oyster_omelette', name: '蚝烙', icon: '🦪', kind: 'food', cuisine: '潮汕风味', region: 'sz', tier: 3,
        price: 60, cost: 18, chefTime: 11, equip: null, research: { cost: 3800, stars: 2 },
        desc: '鲜蚝仔拌薯粉浆，猛火猪油煎到边脆，蘸一碟鱼露，潮汕夜市的灵魂。',
        steps: [
          { type: 'pick', label: '挑蚝仔', target: '🦪', need: 5, decoys: ['🐚', '🦐', '🪨', '🦀'], time: 6, speed: 1.3 },
          { type: 'pour', label: '淋薯粉浆', target: 0.45, tolerance: 0.07, speed: 0.45, color: '#EDE3CF' },
          { type: 'timing', label: '猛火煎脆', rounds: 1, speed: 1.45, zone: 0.16, perfect: 0.05 },
          { type: 'swipe', label: '翻面打蛋', pattern: ['up', 'right', 'down', 'left', 'up', 'down'], time: 6 }
        ] },
      { id: 'sz_braised_goose', name: '潮汕卤鹅', icon: '🦢', kind: 'food', cuisine: '潮汕风味', region: 'sz', tier: 4,
        price: 102, cost: 32, chefTime: 15, equip: null, research: { cost: 5000, stars: 3 },
        desc: '狮头鹅浸在百年老卤里慢慢翻，鹅肝软滑如膏，蘸一碟蒜泥白醋。',
        steps: [
          { type: 'sequence', label: '下卤料', items: ['🧄', '🌶️', '🍂', '🧂', '🍬', '🍶'], decoys: ['🍋', '🥕', '🍓'], time: 8 },
          { type: 'simmer', label: '老卤慢浸', duration: 6, zone: 0.2, drift: 1.4 },
          { type: 'swipe', label: '吊鹅翻卤', pattern: ['up', 'down', 'up', 'down', 'left', 'right', 'up'], time: 7 },
          { type: 'chop', label: '片鹅肉', taps: 20, time: 7, item: '🍗' },
          { type: 'shake', label: '捣蒜泥醋', count: 16, time: 5, item: '🧄' }
        ] },

      /* ============ 上海·南京路 · 本帮菜 ============ */
      { id: 'sh_scallion_noodle', name: '葱油拌面', icon: '🍝', kind: 'food', cuisine: '本帮菜', region: 'sh', tier: 2,
        price: 48, cost: 13, chefTime: 8, equip: null, research: { cost: 3500, stars: 2 },
        desc: '小葱慢火熬到焦黑，葱油拌上酱油，一碗面香透整条弄堂。',
        steps: [
          { type: 'chop', label: '切小葱段', taps: 14, time: 5, item: '🌿' },
          { type: 'simmer', label: '小火熬葱油', duration: 5, zone: 0.25, drift: 1 },
          { type: 'swipe', label: '捞面甩水', pattern: ['up', 'down', 'up', 'down', 'up'], time: 6 },
          { type: 'stir', label: '拌匀葱油', turns: 5, time: 6, item: '🥢' }
        ] },
      { id: 'sh_jiuniang_yuanzi', name: '酒酿圆子', icon: '🍶', kind: 'drink', cuisine: '本帮菜', region: 'sh', tier: 2,
        price: 44, cost: 13, chefTime: 8, equip: null, research: { cost: 3600, stars: 2 },
        desc: '糯米小圆子浮在酒酿甜汤里，打一朵蛋花，撒几粒糖桂花。',
        steps: [
          { type: 'shake', label: '搓小圆子', count: 14, time: 4, item: '⚪' },
          { type: 'simmer', label: '煮圆子', duration: 5, zone: 0.25, drift: 1 },
          { type: 'pour', label: '加酒酿', target: 0.7, tolerance: 0.08, speed: 0.42, color: '#F3EBD3' },
          { type: 'pick', label: '撒桂花', target: '🌼', need: 4, decoys: ['🌸', '🍂', '🌻'], time: 6, speed: 1.2 }
        ] },
      { id: 'sh_xiaolongbao', name: '小笼包', icon: '🥟', kind: 'food', cuisine: '本帮菜', region: 'sh', tier: 3,
        price: 76, cost: 22, chefTime: 12, equip: 'steamer', research: { cost: 4800, stars: 2 },
        desc: '皮薄如纸十八个褶，先开窗再喝汤，烫口的鲜是城隍庙的招牌。',
        steps: [
          { type: 'shake', label: '擀薄皮', count: 14, time: 4, item: '🫓' },
          { type: 'sequence', label: '包皮冻肉馅', items: ['🫓', '🥩', '🍲', '🦀', '🫓'], decoys: ['🥕', '🍋'], time: 8 },
          { type: 'swipe', label: '捏十八褶', pattern: ['right', 'right', 'right', 'right', 'right', 'up'], time: 6 },
          { type: 'bake', label: '大火蒸', duration: 4.5, window: 0.1, item: '🥟' }
        ] },
      { id: 'sh_shengjian', name: '生煎包', icon: '🧆', kind: 'food', cuisine: '本帮菜', region: 'sh', tier: 3,
        price: 70, cost: 21, chefTime: 12, equip: null, research: { cost: 5500, stars: 3 },
        desc: '底部煎出金黄脆壳，顶上撒黑芝麻葱花，一口咬下汤汁四溅。',
        steps: [
          { type: 'sequence', label: '包生煎', items: ['🫓', '🥩', '🍲', '🌿', '🫓'], decoys: ['🍋', '🥕'], time: 8 },
          { type: 'pour', label: '淋面粉水', target: 0.3, tolerance: 0.07, speed: 0.45, color: '#F1ECE0' },
          { type: 'bake', label: '盖盖焖煎', duration: 4.5, window: 0.1, item: '🧆' },
          { type: 'timing', label: '开盖收底', rounds: 1, speed: 1.45, zone: 0.16, perfect: 0.05 }
        ] },
      { id: 'sh_braised_pork', name: '本帮红烧肉', icon: '🥩', kind: 'food', cuisine: '本帮菜', region: 'sh', tier: 3,
        price: 86, cost: 25, chefTime: 13, equip: null, research: { cost: 7000, stars: 3 },
        desc: '浓油赤酱，冰糖炒色，五花肉炖到红亮颤抖，筷子一夹就化。',
        steps: [
          { type: 'chop', label: '切五花块', taps: 16, time: 6, item: '🥩' },
          { type: 'timing', label: '冰糖炒色', rounds: 1, speed: 1.5, zone: 0.15, perfect: 0.05 },
          { type: 'pour', label: '烹黄酒酱油', target: 0.6, tolerance: 0.07, speed: 0.45, color: '#7A2E12' },
          { type: 'simmer', label: '小火慢炖', duration: 6, zone: 0.22, drift: 1.2 },
          { type: 'stir', label: '大火收汁', turns: 6, time: 6, item: '🥄' }
        ] },

      /* ============ 成都·春熙路 · 川味 ============ */
      { id: 'cd_dandan_noodle', name: '担担面', icon: '🍜', kind: 'food', cuisine: '川味', region: 'cd', tier: 2,
        price: 48, cost: 14, chefTime: 9, equip: null, research: { cost: 4500, stars: 2 },
        desc: '芽菜肉臊压在碗底，红油麻酱一拌，麻辣鲜香挂满每一根面。',
        steps: [
          { type: 'stir', label: '炒芽菜肉臊', turns: 5, time: 6, item: '🥢' },
          { type: 'sequence', label: '调红油碗底', items: ['🌶️', '🥜', '🧄', '🍶'], decoys: ['🍬'], time: 8 },
          { type: 'simmer', label: '煮面', duration: 5, zone: 0.25, drift: 1.1 },
          { type: 'swipe', label: '拌匀', pattern: ['left', 'right', 'left', 'right', 'up'], time: 6 }
        ] },
      { id: 'cd_gaiwan_tea', name: '盖碗茶', icon: '🍵', kind: 'drink', cuisine: '川味', region: 'cd', tier: 2,
        price: 44, cost: 11, chefTime: 8, equip: null, research: { cost: 4600, stars: 2 },
        desc: '茶馆里掺茶师傅隔着一米长嘴铜壶凌空一注，滴水不溅，摆一下午龙门阵。',
        steps: [
          { type: 'pick', label: '投茉莉花茶', target: '🍃', need: 4, decoys: ['🍂', '🌿', '🌾'], time: 6, speed: 1.2 },
          { type: 'swipe', label: '长嘴壶功夫', pattern: ['up', 'left', 'down', 'right', 'up'], time: 6 },
          { type: 'pour', label: '凌空掺茶', target: 0.8, tolerance: 0.07, speed: 0.45, color: '#C9B04A' }
        ] },
      { id: 'cd_ice_jelly', name: '红糖冰粉', icon: '🧊', kind: 'food', cuisine: '川味', region: 'cd', tier: 2,
        price: 46, cost: 12, chefTime: 8, equip: null, research: { cost: 5000, stars: 3 },
        desc: '手搓冰粉晶莹透亮，淋红糖水，撒山楂、葡萄干、花生碎，辣完来一碗。',
        steps: [
          { type: 'shake', label: '手搓冰粉籽', count: 14, time: 4, item: '💧' },
          { type: 'pour', label: '淋红糖水', target: 0.55, tolerance: 0.08, speed: 0.42, color: '#8B3A1A' },
          { type: 'sequence', label: '撒小料', items: ['🍒', '🍇', '🥜', '🍯'], decoys: ['🌶️'], time: 8 }
        ] },
      { id: 'cd_mapo_tofu', name: '麻婆豆腐', icon: '🌶️', kind: 'food', cuisine: '川味', region: 'cd', tier: 3,
        price: 68, cost: 19, chefTime: 11, equip: null, research: { cost: 6500, stars: 3 },
        desc: '麻、辣、烫、香、酥、嫩、鲜、活，八个字一口吃全，陈麻婆的百年手艺。',
        steps: [
          { type: 'chop', label: '切豆腐块', taps: 16, time: 6, item: '⬜' },
          { type: 'stir', label: '炒香豆瓣牛肉末', turns: 6, time: 6, item: '🌶️' },
          { type: 'simmer', label: '小火烧入味', duration: 6, zone: 0.22, drift: 1.2 },
          { type: 'pour', label: '三次勾芡', target: 0.5, tolerance: 0.07, speed: 0.45, color: '#B8321C' }
        ] },
      { id: 'cd_boiled_fish', name: '水煮鱼', icon: '🐟', kind: 'food', cuisine: '川味', region: 'cd', tier: 4,
        price: 118, cost: 38, chefTime: 15, equip: null, research: { cost: 9000, stars: 4 },
        desc: '满盆红油漂着辣椒花椒，热油一泼滋啦作响，鱼片嫩得像豆花。',
        steps: [
          { type: 'pick', label: '挑活鱼', target: '🐟', need: 5, decoys: ['🐠', '🦐', '🦑', '🐡'], time: 6, speed: 1.5 },
          { type: 'chop', label: '片鱼片', taps: 20, time: 7, item: '🐟' },
          { type: 'simmer', label: '滑煮鱼片', duration: 6, zone: 0.2, drift: 1.4 },
          { type: 'sequence', label: '铺豆芽辣椒', items: ['🥬', '🐟', '🌶️', '🧄', '🧅', '🥜'], decoys: ['🍋', '🍓', '🥕'], time: 8 },
          { type: 'timing', label: '热油一泼', rounds: 2, speed: 1.75, zone: 0.13, perfect: 0.04 }
        ] },

      /* ============ 北京·王府井 · 京味 ============ */
      { id: 'bj_zhajiang_noodle', name: '老北京炸酱面', icon: '🍜', kind: 'food', cuisine: '京味', region: 'bj', tier: 2,
        price: 60, cost: 16, chefTime: 9, equip: null, research: { cost: 6000, stars: 3 },
        desc: '黄酱干酱小火咕嘟出油，八样菜码码满一碗，拌开了就是胡同的味儿。',
        steps: [
          { type: 'simmer', label: '小火熬炸酱', duration: 5, zone: 0.24, drift: 1.1 },
          { type: 'swipe', label: '抻面', pattern: ['left', 'right', 'left', 'right', 'down'], time: 6 },
          { type: 'sequence', label: '码菜码', items: ['🥒', '🥕', '🫛', '🥬'], decoys: ['🍋'], time: 8 },
          { type: 'stir', label: '拌面', turns: 5, time: 6, item: '🥢' }
        ] },
      { id: 'bj_sour_plum', name: '冰镇酸梅汤', icon: '🥃', kind: 'drink', cuisine: '京味', region: 'bj', tier: 2,
        price: 52, cost: 14, chefTime: 8, equip: null, research: { cost: 6200, stars: 3 },
        desc: '乌梅山楂桂花熬足三个钟，冰镇后酸甜生津，老北京的消暑神器。',
        steps: [
          { type: 'sequence', label: '下乌梅山楂', items: ['🫐', '🍒', '🌼', '🍬'], decoys: ['🍋'], time: 8 },
          { type: 'simmer', label: '慢火熬煮', duration: 5, zone: 0.24, drift: 1.1 },
          { type: 'pick', label: '加冰', target: '🧊', need: 4, decoys: ['🍬', '🧂', '🥚'], time: 6, speed: 1.2 },
          { type: 'pour', label: '倒入大碗', target: 0.8, tolerance: 0.07, speed: 0.45, color: '#5B1A12' }
        ] },
      { id: 'bj_donkey_roll', name: '驴打滚', icon: '🍡', kind: 'food', cuisine: '京味', region: 'bj', tier: 2,
        price: 54, cost: 15, chefTime: 9, equip: null, research: { cost: 7000, stars: 3 },
        desc: '黄豆面里打个滚，卷上红豆沙切段，香甜软糯，像小毛驴在黄土里撒欢。',
        steps: [
          { type: 'bake', label: '蒸糯米团', duration: 4, window: 0.12, item: '🍚' },
          { type: 'sequence', label: '铺豆沙卷起', items: ['🍚', '🫘', '🍚', '🥜'], decoys: ['🍓'], time: 8 },
          { type: 'chop', label: '切段', taps: 14, time: 5, item: '🍡' }
        ] },
      { id: 'bj_mutton_hotpot', name: '铜锅涮羊肉', icon: '🫕', kind: 'food', cuisine: '京味', region: 'bj', tier: 3,
        price: 100, cost: 30, chefTime: 12, equip: null, research: { cost: 9000, stars: 4 },
        desc: '炭火铜锅清汤翻滚，手切鲜羊肉七八秒涮熟，蘸一口麻酱韭菜花。',
        steps: [
          { type: 'chop', label: '手切羊肉片', taps: 18, time: 6, item: '🥩' },
          { type: 'sequence', label: '调麻酱小料', items: ['🥜', '🌸', '🧂', '🌶️', '🧄'], decoys: ['🍬', '🍋'], time: 8 },
          { type: 'simmer', label: '炭火看锅', duration: 6, zone: 0.22, drift: 1.2 },
          { type: 'timing', label: '七秒涮熟', rounds: 1, speed: 1.5, zone: 0.15, perfect: 0.05 }
        ] },
      { id: 'bj_peking_duck', name: '北京烤鸭', icon: '🦆', kind: 'food', cuisine: '京味', region: 'bj', tier: 4,
        price: 176, cost: 57, chefTime: 16, equip: 'roaster', research: { cost: 12000, stars: 4 },
        desc: '果木挂炉烤到枣红油亮，片鸭师傅一百零八刀，片片带皮带肉。',
        steps: [
          { type: 'pour', label: '烫皮淋糖水', target: 0.5, tolerance: 0.06, speed: 0.5, color: '#B5542A' },
          { type: 'bake', label: '果木挂炉', duration: 5, window: 0.08, item: '🦆' },
          { type: 'timing', label: '挑杆转鸭', rounds: 3, speed: 1.8, zone: 0.12, perfect: 0.04 },
          { type: 'chop', label: '片鸭一百零八刀', taps: 22, time: 7, item: '🦆' },
          { type: 'sequence', label: '卷荷叶饼', items: ['🫓', '🍯', '🦆', '🥒', '🧅', '🫓'], decoys: ['🥕', '🍋', '🧀'], time: 8 }
        ] },
      // ===== 高档招牌菜（每城 2~3 道，越后面的城市越贵） =====
      { id: 'hk_typhoon_crab', name: '金牌避风塘炒蟹', icon: '🦀', kind: 'food', cuisine: '港式珍馐', tier: 4, price: 168, cost: 55, chefTime: 16, equip: 'fryer', research: { cost: 6000, stars: 4 },
        desc: '一整只肉蟹裹满金黄蒜酥，铜锣湾避风塘的夜宵传奇。',
        steps: [{ type: 'pick', label: '挑膏蟹', target: '🦀', need: 3, decoys: ['🦞', '🐚', '🦐'], time: 6, speed: 1.3 }, { type: 'chop', label: '斩蟹件', taps: 18, time: 5, item: '🦀' }, { type: 'timing', label: '猛火炸蟹', rounds: 2, speed: 1.6, zone: 0.14, perfect: 0.05 }, { type: 'stir', label: '炒蒜酥', turns: 6, time: 6, item: '🧄' }] },
      { id: 'hk_abalone_rice', name: '鲍汁捞饭', icon: '🐚', kind: 'food', cuisine: '港式珍馐', tier: 4, price: 198, cost: 66, chefTime: 18, equip: null, research: { cost: 9000, stars: 5 },
        desc: '三头溏心鲍慢火煨足八小时，一勺鲍汁捞白饭。',
        steps: [{ type: 'simmer', label: '慢煨鲍鱼', duration: 6, zone: 0.18, drift: 1.4 }, { type: 'bake', label: '收浓鲍汁', duration: 4.5, window: 0.09, item: '🐚' }, { type: 'sequence', label: '摆盘', items: ['🍚', '🐚', '🥦', '🥢'], decoys: ['🥚', '🍋'], time: 7 }] },

      { id: 'gz_roast_suckling_pig', name: '脆皮烧乳猪', icon: '🐖', kind: 'food', cuisine: '广府早茶', region: 'gz', tier: 4, price: 228, cost: 72, chefTime: 18, equip: 'roaster', research: { cost: 12000, stars: 3 },
        desc: '皮脆如薄饼，一刀下去咔嚓作响，广府宴席的头牌。',
        steps: [{ type: 'pour', label: '刷麦芽糖水', target: 0.72, tolerance: 0.06, speed: 0.4, color: '#B5651D' }, { type: 'bake', label: '明炉烧皮', duration: 5, window: 0.08, item: '🐖' }, { type: 'timing', label: '转叉均匀受火', rounds: 3, speed: 1.6, zone: 0.14, perfect: 0.05 }, { type: 'chop', label: '片乳猪', taps: 20, time: 5, item: '🐖' }] },
      { id: 'gz_steamed_grouper', name: '清蒸东星斑', icon: '🐟', kind: 'food', cuisine: '广府早茶', region: 'gz', tier: 4, price: 288, cost: 95, chefTime: 18, equip: 'steamer', research: { cost: 16000, stars: 4 },
        desc: '活鱼现捞，蒸八分钟，淋一勺热油，鲜得眉毛都掉。',
        steps: [{ type: 'pick', label: '捞活东星斑', target: '🐟', need: 2, decoys: ['🐠', '🐡', '🦑'], time: 6, speed: 1.4 }, { type: 'bake', label: '猛火蒸八分钟', duration: 5, window: 0.07, item: '🐟' }, { type: 'pour', label: '淋热油豉油', target: 0.55, tolerance: 0.06, speed: 0.45, color: '#5C3317' }] },
      { id: 'gz_aged_puer', name: '三十年陈普洱', icon: '🫖', kind: 'drink', cuisine: '广府早茶', region: 'gz', tier: 3, price: 128, cost: 36, chefTime: 10, equip: null, research: { cost: 8000, stars: 3 },
        desc: '茶楼压箱底的老茶饼，汤色红浓，陈香入喉。',
        steps: [{ type: 'pour', label: '温杯洗茶', target: 0.4, tolerance: 0.07, speed: 0.4, color: '#6B2E12' }, { type: 'timing', label: '掐准出汤', rounds: 2, speed: 1.4, zone: 0.15, perfect: 0.05 }, { type: 'pour', label: '分茶入杯', target: 0.8, tolerance: 0.06, speed: 0.35, color: '#8B3A1A' }] },

      { id: 'sz_chaoshan_beef_hotpot', name: '潮汕鲜牛肉火锅', icon: '🥩', kind: 'food', cuisine: '潮汕风味', region: 'sz', tier: 4, price: 198, cost: 62, chefTime: 16, equip: null, research: { cost: 14000, stars: 3 },
        desc: '吊龙、匙柄、五花趾，现切现涮，数着秒数捞起。',
        steps: [{ type: 'pick', label: '挑吊龙', target: '🥩', need: 4, decoys: ['🍖', '🥓', '🍗'], time: 7, speed: 1.3 }, { type: 'chop', label: '手切牛肉', taps: 20, time: 5, item: '🥩' }, { type: 'simmer', label: '清汤锅底', duration: 5, zone: 0.2, drift: 1.4 }, { type: 'timing', label: '涮八秒起锅', rounds: 3, speed: 1.7, zone: 0.13, perfect: 0.045 }] },
      { id: 'sz_raw_marinated_crab', name: '潮汕生腌膏蟹', icon: '🦀', kind: 'food', cuisine: '潮汕风味', region: 'sz', tier: 4, price: 258, cost: 82, chefTime: 16, equip: null, research: { cost: 18000, stars: 4 },
        desc: '满膏红蟹浸足一夜，蟹膏如果冻，是潮汕人的“毒药”。',
        steps: [{ type: 'pick', label: '挑满膏红蟹', target: '🦀', need: 3, decoys: ['🦞', '🦐', '🐚'], time: 6, speed: 1.5 }, { type: 'sequence', label: '调腌汁', items: ['🧄', '🌶️', '🧂', '🍶', '🌿'], decoys: ['🍬', '🍋'], time: 8 }, { type: 'pour', label: '浸蟹', target: 0.85, tolerance: 0.05, speed: 0.4, color: '#7A2E1E' }, { type: 'chop', label: '斩件摆盘', taps: 16, time: 4, item: '🦀' }] },
      { id: 'sz_gongfu_tea', name: '单丛功夫茶', icon: '🍵', kind: 'drink', cuisine: '潮汕风味', region: 'sz', tier: 3, price: 118, cost: 30, chefTime: 10, equip: null, research: { cost: 9000, stars: 3 },
        desc: '凤凰单丛，关公巡城、韩信点兵，一泡一泡慢慢喝。',
        steps: [{ type: 'swipe', label: '关公巡城', pattern: ['left', 'right', 'left', 'right', 'down'], time: 5 }, { type: 'pour', label: '韩信点兵', target: 0.75, tolerance: 0.05, speed: 0.4, color: '#B8860B' }] },

      { id: 'sh_cheese_lobster', name: '芝士焗波士顿龙虾', icon: '🦞', kind: 'food', cuisine: '本帮菜', region: 'sh', tier: 4, price: 388, cost: 130, chefTime: 18, equip: 'oven', research: { cost: 22000, stars: 3 },
        desc: '一只两斤的波士顿龙虾，芝士焗到拉丝，外滩饭局必点。',
        steps: [{ type: 'pick', label: '挑活龙虾', target: '🦞', need: 2, decoys: ['🦐', '🦀', '🐟'], time: 6, speed: 1.4 }, { type: 'chop', label: '开边剁虾', taps: 18, time: 5, item: '🦞' }, { type: 'sequence', label: '铺料', items: ['🦞', '🧈', '🧀', '🧄', '🌿'], decoys: ['🍫', '🍓'], time: 8 }, { type: 'bake', label: '焗至拉丝', duration: 5, window: 0.08, item: '🦞' }] },
      { id: 'sh_hairy_crab', name: '阳澄湖大闸蟹', icon: '🦀', kind: 'food', cuisine: '本帮菜', region: 'sh', tier: 4, price: 298, cost: 100, chefTime: 16, equip: 'steamer', research: { cost: 18000, stars: 3 },
        desc: '九雌十雄，金秋膏满，配一碟姜醋一壶黄酒。',
        steps: [{ type: 'pick', label: '挑满黄母蟹', target: '🦀', need: 3, decoys: ['🦞', '🐚', '🦐'], time: 6, speed: 1.4 }, { type: 'sequence', label: '扎蟹配紫苏', items: ['🦀', '🌿', '🧵'], decoys: ['🍋'], time: 6 }, { type: 'bake', label: '清蒸十五分钟', duration: 5, window: 0.08, item: '🦀' }, { type: 'pour', label: '调姜醋', target: 0.5, tolerance: 0.06, speed: 0.4, color: '#4A2A12' }] },
      { id: 'sh_crab_roe_rice', name: '秃黄油拌饭', icon: '🍚', kind: 'food', cuisine: '本帮菜', region: 'sh', tier: 4, price: 268, cost: 85, chefTime: 16, equip: null, research: { cost: 20000, stars: 4 },
        desc: '二十只蟹才熬出一小罐蟹黄蟹膏，拌进热饭里金灿灿。',
        steps: [{ type: 'chop', label: '拆蟹黄', taps: 22, time: 5, item: '🦀' }, { type: 'simmer', label: '猪油熬蟹膏', duration: 6, zone: 0.17, drift: 1.5 }, { type: 'stir', label: '拌饭', turns: 5, time: 5, item: '🍚' }] },

      { id: 'cd_cabbage_in_broth', name: '开水白菜', icon: '🥬', kind: 'food', cuisine: '川味', region: 'cd', tier: 4, price: 368, cost: 110, chefTime: 18, equip: null, research: { cost: 24000, stars: 4 },
        desc: '看似一碗清水白菜，实则是老母鸡火腿吊了一天的高汤——国宴名菜。',
        steps: [{ type: 'simmer', label: '吊高汤', duration: 7, zone: 0.16, drift: 1.6 }, { type: 'pour', label: '扫汤澄清', target: 0.6, tolerance: 0.05, speed: 0.35, color: '#F2E6B8' }, { type: 'chop', label: '修白菜心', taps: 14, time: 4, item: '🥬' }, { type: 'bake', label: '蒸菜心', duration: 4.5, window: 0.08, item: '🥬' }] },
      { id: 'cd_rattan_pepper_grouper', name: '藤椒石斑鱼', icon: '🐟', kind: 'food', cuisine: '川味', region: 'cd', tier: 4, price: 238, cost: 76, chefTime: 16, equip: null, research: { cost: 16000, stars: 3 },
        desc: '整条石斑片成薄片，一勺滚油泼上鲜藤椒，麻香扑鼻。',
        steps: [{ type: 'pick', label: '挑石斑', target: '🐟', need: 2, decoys: ['🐠', '🐡', '🦑'], time: 6, speed: 1.4 }, { type: 'chop', label: '片鱼片', taps: 20, time: 5, item: '🐟' }, { type: 'simmer', label: '汆鱼片', duration: 5, zone: 0.2, drift: 1.4 }, { type: 'pour', label: '泼藤椒油', target: 0.7, tolerance: 0.06, speed: 0.45, color: '#8FA31E' }] },
      { id: 'cd_bamboo_leaf_tea', name: '明前竹叶青', icon: '🍃', kind: 'drink', cuisine: '川味', region: 'cd', tier: 3, price: 128, cost: 32, chefTime: 9, equip: null, research: { cost: 9000, stars: 3 },
        desc: '峨眉山明前嫩芽，玻璃杯里根根竖立如竹林。',
        steps: [{ type: 'pick', label: '挑一芽一叶', target: '🍃', need: 4, decoys: ['🍂', '🌿'], time: 6, speed: 1.3 }, { type: 'pour', label: '八十度水注杯', target: 0.7, tolerance: 0.05, speed: 0.4, color: '#C9D96F' }] },

      { id: 'bj_buddha_jumps', name: '国宴佛跳墙', icon: '🏺', kind: 'food', cuisine: '京味', region: 'bj', tier: 4, price: 588, cost: 190, chefTime: 20, equip: null, research: { cost: 40000, stars: 4 },
        desc: '鲍鱼、海参、花胶、干贝封坛慢煨，坛启荤香飘四邻。',
        steps: [{ type: 'sequence', label: '入坛配料', items: ['🐚', '🥒', '🦪', '🍄', '🥚', '🍗'], decoys: ['🍫', '🍓', '🥕'], time: 9 }, { type: 'pour', label: '注高汤封坛', target: 0.82, tolerance: 0.05, speed: 0.35, color: '#C68A3E' }, { type: 'simmer', label: '文火慢煨', duration: 7, zone: 0.15, drift: 1.7 }, { type: 'bake', label: '开坛时机', duration: 5, window: 0.07, item: '🏺' }] },
      { id: 'bj_braised_sea_cucumber', name: '葱烧海参', icon: '🥒', kind: 'food', cuisine: '京味', region: 'bj', tier: 4, price: 428, cost: 140, chefTime: 18, equip: null, research: { cost: 30000, stars: 4 },
        desc: '鲁菜进京的头牌，大葱煸出葱油，海参软糯弹牙。',
        steps: [{ type: 'chop', label: '切葱段', taps: 18, time: 4, item: '🧅' }, { type: 'timing', label: '煸葱油', rounds: 3, speed: 1.8, zone: 0.12, perfect: 0.045 }, { type: 'stir', label: '烧海参', turns: 6, time: 6, item: '🥒' }, { type: 'swipe', label: '大翻勺', pattern: ['up', 'up', 'down', 'up', 'down', 'up'], time: 5 }] },
      { id: 'bj_imperial_duck_feast', name: '宫廷烤鸭全席', icon: '🦆', kind: 'food', cuisine: '京味', region: 'bj', tier: 4, price: 688, cost: 220, chefTime: 22, equip: 'roaster', research: { cost: 50000, stars: 5 },
        desc: '一鸭四吃：片皮、鸭架汤、芥末鸭掌、鸭肝，王府井的压轴大戏。',
        steps: [{ type: 'bake', label: '挂炉烤鸭', duration: 5.5, window: 0.07, item: '🦆' }, { type: 'chop', label: '片一百零八刀', taps: 24, time: 5, item: '🦆' }, { type: 'simmer', label: '熬鸭架汤', duration: 5, zone: 0.18, drift: 1.5 }, { type: 'sequence', label: '四吃摆席', items: ['🦆', '🥣', '🥒', '🫓', '🧅'], decoys: ['🍓', '🍫'], time: 8 }] },
      { id: 'bj_dahongpao', name: '母树大红袍', icon: '🍵', kind: 'drink', cuisine: '京味', region: 'bj', tier: 3, price: 188, cost: 50, chefTime: 10, equip: null, research: { cost: 16000, stars: 4 },
        desc: '茶中状元，岩骨花香，一泡值千金。',
        steps: [{ type: 'pour', label: '沸水温壶', target: 0.45, tolerance: 0.06, speed: 0.4, color: '#7B3F1A' }, { type: 'timing', label: '三秒出汤', rounds: 3, speed: 1.6, zone: 0.13, perfect: 0.045 }, { type: 'pour', label: '分杯', target: 0.78, tolerance: 0.05, speed: 0.35, color: '#9C4A1C' }] }

    ],

    customers: [
      { id: 'student', name: '学生仔', icons: ['🧑‍🎓', '👩‍🎓', '👦', '👧'], patience: 75, budget: 32, tipRate: 0.03, drinkChance: 0.5,
        group: [1, 2], weight: 6, minStars: 0, repImpact: 1, picky: 0.3, desc: '放学成群结队，预算紧，最爱冻柠茶。' },
      { id: 'office', name: '打工仔', icons: ['🧑‍💼', '👩‍💼', '👨‍💻'], patience: 58, budget: 50, tipRate: 0.06, drinkChance: 0.55,
        group: [1, 2], weight: 6, minStars: 0, repImpact: 1, picky: 0.45, desc: '午饭只有一小时，最怕等。' },
      { id: 'uncle', name: '街坊阿伯', icons: ['👴', '🧓'], patience: 90, budget: 38, tipRate: 0.04, drinkChance: 0.7,
        group: [1, 1], weight: 5, minStars: 0, repImpact: 1, picky: 0.5, desc: '一份报纸一杯奶茶坐一上午，嘴刁但有耐性。' },
      { id: 'auntie', name: '师奶', icons: ['👩', '👵', '🙋‍♀️'], patience: 80, budget: 45, tipRate: 0.03, drinkChance: 0.5,
        group: [1, 2], weight: 4, minStars: 0, repImpact: 1.2, picky: 0.55, desc: '买完菜带仔女来饮茶，口碑传得最快。' },
      { id: 'taxi', name: '的士司机', icons: ['🧔', '👨‍🦲'], patience: 45, budget: 45, tipRate: 0.08, drinkChance: 0.6,
        group: [1, 1], weight: 3, minStars: 0, repImpact: 1, picky: 0.35, desc: '车停门口随时抄牌，快就是一切。' },
      { id: 'couple', name: '情侣', icons: ['👩', '👨', '👱‍♀️', '👱'], patience: 85, budget: 70, tipRate: 0.1, drinkChance: 0.9,
        group: [2, 2], weight: 4, minStars: 1, repImpact: 1, picky: 0.5, desc: '慢慢吃慢慢倾，心情好就多给小费。' },
      { id: 'tourist', name: '游客', icons: ['🧳', '📷', '🧑‍🦰'], patience: 85, budget: 90, tipRate: 0.12, drinkChance: 0.75,
        group: [2, 3], weight: 3, minStars: 1, repImpact: 1.5, picky: 0.55, desc: '拿着攻略来打卡，出手阔绰，会在网上写评价。' },
      { id: 'critic', name: '食评家', icons: ['🧐'], patience: 80, budget: 150, tipRate: 0.15, drinkChance: 0.8,
        group: [1, 1], weight: 1, minStars: 1, repImpact: 4, picky: 0.8, desc: '一篇文章能捧红你，也能踩死你。' },
      { id: 'influencer', name: '网红', icons: ['🤳', '💃'], patience: 70, budget: 120, tipRate: 0.2, drinkChance: 1,
        group: [1, 2], weight: 0, minStars: 0, repImpact: 8, picky: 0.7, desc: '先拍照后开饭，一条短片可以带来一条街的人。' },
      { id: 'tycoon', name: '富商', icons: ['🤵', '🎩'], patience: 75, budget: 420, tipRate: 0.25, drinkChance: 0.9,
        group: [1, 3], weight: 1.5, minStars: 3, repImpact: 2, picky: 0.75, desc: '只点最贵的，满意了小费随手就是一张红底。', luxury: true },
      { id: 'celebrity', name: '明星', icons: ['🕶️', '🌟'], patience: 65, budget: 350, tipRate: 0.3, drinkChance: 1,
        group: [1, 2], weight: 1, minStars: 4, repImpact: 3, picky: 0.8, desc: '戴着墨镜低调入座，被认出来就全场轰动。', luxury: true },
      { id: 'boss_banquet', name: '老板宴请', icons: ['🤵', '👔', '💼'], patience: 70, budget: 520, tipRate: 0.2, drinkChance: 0.9,
        group: [2, 4], weight: 1.6, minStars: 3, repImpact: 2, picky: 0.7, desc: '谈生意请客，专挑贵的点，要的就是面子。', luxury: true },
      { id: 'gourmet_judge', name: '美食指南评审', icons: ['🎩'], patience: 60, budget: 900, tipRate: 0.25, drinkChance: 1,
        group: [1, 2], weight: 0.8, minStars: 4, repImpact: 5, picky: 0.85, desc: '暗访评审，只点招牌大菜，一颗星一颗星地打分。', luxury: true }
    ],

    staff: [
      { id: 'waiter', role: 'waiter', name: '服务员', icon: '🧑‍💼', desc: '自动为客人点单、上菜，让全场客人更有耐心',
        hireCost: 420, maxCount: 3, unlockStars: 0,
        levels: [
          { wage: 35, speed: 1.0, quality: 0, maxTier: 0, bonus: 0.08, upgradeCost: 0 },
          { wage: 45, speed: 1.3, quality: 0, maxTier: 0, bonus: 0.12, upgradeCost: 350 },
          { wage: 60, speed: 1.6, quality: 0, maxTier: 0, bonus: 0.16, upgradeCost: 800 },
          { wage: 75, speed: 2.0, quality: 0, maxTier: 0, bonus: 0.2, upgradeCost: 1600 }
        ] },
      { id: 'chef', role: 'chef', name: '厨师', icon: '👨‍🍳', desc: '自动做食物（等级越高能做越难的菜）',
        hireCost: 560, maxCount: 3, unlockStars: 0,
        levels: [
          { wage: 55, speed: 1.0, quality: 0.55, maxTier: 1, bonus: 0, upgradeCost: 0 },
          { wage: 75, speed: 1.15, quality: 0.65, maxTier: 2, bonus: 0, upgradeCost: 600 },
          { wage: 100, speed: 1.3, quality: 0.76, maxTier: 3, bonus: 0, upgradeCost: 1400 },
          { wage: 130, speed: 1.5, quality: 0.88, maxTier: 4, bonus: 0, upgradeCost: 2800 }
        ] },
      { id: 'barista', role: 'barista', name: '水吧师傅', icon: '🧑‍🍳', desc: '自动做饮品（等级越高能做越难的饮品）',
        hireCost: 420, maxCount: 2, unlockStars: 0,
        levels: [
          { wage: 40, speed: 1.0, quality: 0.55, maxTier: 1, bonus: 0, upgradeCost: 0 },
          { wage: 55, speed: 1.2, quality: 0.66, maxTier: 2, bonus: 0, upgradeCost: 450 },
          { wage: 75, speed: 1.4, quality: 0.77, maxTier: 3, bonus: 0, upgradeCost: 1100 },
          { wage: 95, speed: 1.6, quality: 0.86, maxTier: 4, bonus: 0, upgradeCost: 2200 }
        ] },
      { id: 'cashier', role: 'cashier', name: '收银员', icon: '💁', desc: '自动收钱，嘴甜多收小费',
        hireCost: 380, maxCount: 1, unlockStars: 0,
        levels: [
          { wage: 30, speed: 1.0, quality: 0, maxTier: 0, bonus: 0.03, upgradeCost: 0 },
          { wage: 40, speed: 1.4, quality: 0, maxTier: 0, bonus: 0.06, upgradeCost: 400 },
          { wage: 55, speed: 1.8, quality: 0, maxTier: 0, bonus: 0.1, upgradeCost: 1000 }
        ] },
      { id: 'packer', role: 'packer', name: '打包员', icon: '📦', desc: '外卖单自动打包（外卖开通后才能雇）',
        hireCost: 420, maxCount: 2, unlockStars: 2,
        levels: [
          { wage: 40, speed: 1.0, quality: 0, maxTier: 0, bonus: 0, upgradeCost: 0 },
          { wage: 55, speed: 1.4, quality: 0, maxTier: 0, bonus: 0, upgradeCost: 500 },
          { wage: 70, speed: 1.8, quality: 0, maxTier: 0, bonus: 0, upgradeCost: 1100 }
        ] }
    ],

    equipment: [
      { id: 'steamer', name: '竹蒸笼', icon: '🥟', cost: 350, stars: 1, desc: '解锁虾饺、烧卖、肠粉、叉烧包、流沙包等蒸点' },
      { id: 'fryer', name: '深炸炉', icon: '🍟', cost: 450, stars: 1, desc: '解锁西多士、猪扒包、炸鸡翼、椒盐鲜鱿' },
      { id: 'roaster', name: '烧味炉', icon: '🔥', cost: 650, stars: 1, desc: '挂起烧腊，解锁叉烧、烧鹅、烧肉、乳猪' },
      { id: 'coffee', name: '咖啡机', icon: '☕', cost: 700, stars: 2, desc: '解锁鸳鸯、冻啡、泡沫拿铁、提拉米苏' },
      { id: 'oven', name: '焗炉', icon: '♨️', cost: 800, stars: 2, desc: '解锁蛋挞、焗猪扒饭、葡国鸡饭、焗龙虾伊面' },
      { id: 'icecream', name: '雪糕机', icon: '🍦', cost: 1000, stars: 3, desc: '解锁芒果沙冰、朱古力新地、雪糕鸡蛋仔' }
    ],

    upgrades: [
      { id: 'tables', name: '加卡座', icon: '🪑', effect: 'tables', desc: '多摆几张卡座，扩建阁楼一次加两张，再往后扩建二楼',
        levels: [{ cost: 250, value: 3 }, { cost: 600, value: 4 }, { cost: 1200, value: 5 }, { cost: 2200, value: 6 }, { cost: 4000, value: 8 },
          { cost: 12000, value: 10 }, { cost: 25000, value: 12 }] },
      { id: 'menu', name: '餐牌扩充', icon: '📜', effect: 'menuSlots', desc: '墙上多贴几张餐牌，同时上架更多菜',
        levels: [{ cost: 250, value: 6 }, { cost: 700, value: 8 }, { cost: 1500, value: 10 }, { cost: 2800, value: 12 },
          { cost: 5000, value: 14 }, { cost: 9000, value: 16 }] },
      { id: 'decor', name: '冷气卡座', icon: '❄️', effect: 'patience', desc: '换上冷气和软垫卡座，客人坐得住',
        levels: [{ cost: 400, value: 1.1 }, { cost: 1000, value: 1.2 }, { cost: 2200, value: 1.3 }] },
      { id: 'ads', name: '霓虹招牌', icon: '🏮', effect: 'spawn', desc: '一块闪亮霓虹灯，路过的人都想进来',
        levels: [{ cost: 500, value: 1.15 }, { cost: 1200, value: 1.3 }, { cost: 2500, value: 1.45 },
          { cost: 8000, value: 1.7 }, { cost: 16000, value: 1.95 }] },
      { id: 'tools', name: '顺手厨具', icon: '🔪', effect: 'ease', desc: '好刀好镬，亲手做菜更容易',
        levels: [{ cost: 300, value: 0.1 }, { cost: 900, value: 0.2 }, { cost: 2000, value: 0.3 }] },
      { id: 'kitchen', name: '猛火灶头', icon: '🍳', effect: 'chefSpeed', desc: '火力更猛，员工出品更快',
        levels: [{ cost: 600, value: 1.15 }, { cost: 1400, value: 1.3 }, { cost: 3000, value: 1.5 }] },
      { id: 'brand', name: '老字号招牌', icon: '📰', effect: 'repGain', desc: '上报纸、挂牌匾，口碑增长更快',
        levels: [{ cost: 700, value: 1.15 }, { cost: 1600, value: 1.3 }, { cost: 3200, value: 1.5 }] },
      { id: 'deliv_ads', name: '外卖满减', icon: '🎟️', effect: 'deliveryRate', desc: '平台上挂满减券，外卖订单来得更密',
        levels: [{ cost: 1500, value: 1.2 }, { cost: 4000, value: 1.45 }, { cost: 9000, value: 1.75 }, { cost: 18000, value: 2.1 }] },
      { id: 'deliv_box', name: '保温外卖箱', icon: '🧊', effect: 'deliveryTime', desc: '外卖时限更长，送到还是热辣辣',
        levels: [{ cost: 1200, value: 1.15 }, { cost: 3500, value: 1.3 }, { cost: 8000, value: 1.5 }] },
      { id: 'deliv_combo', name: '套餐组合', icon: '🍱', effect: 'deliverySize', desc: '外卖单平均份数更多（每单额外最多加几份）',
        levels: [{ cost: 2500, value: 1 }, { cost: 7000, value: 2 }] }
    ],

    events: [
      { id: 'normal', name: '平常日', icon: '☀️', desc: '街坊照常光顾，一切如常。', weight: 10, minDay: 1,
        effects: { spawnMul: 1, deliveryMul: 1, priceMul: 1, patienceMul: 1, critic: false, influencer: false } },
      { id: 'weekend', name: '周末人潮', icon: '🎉', desc: '周末一家大小出来饮茶，客多但都心急。', weight: 3, minDay: 2,
        effects: { spawnMul: 1.4, deliveryMul: 1.2, priceMul: 1, patienceMul: 0.9, critic: false, influencer: false } },
      { id: 'summer', name: '夏日炎炎', icon: '🥵', desc: '热到冒烟，客人心烦气躁，个个都想叫外卖冻饮。', weight: 2, minDay: 3,
        effects: { spawnMul: 1.1, deliveryMul: 1.3, priceMul: 1, patienceMul: 0.8, critic: false, influencer: false } },
      { id: 'rain', name: '暴雨', icon: '🌧️', desc: '黑色暴雨警告，堂食少了，外卖订单翻倍。', weight: 2, minDay: 3,
        effects: { spawnMul: 0.65, deliveryMul: 2, priceMul: 1, patienceMul: 1.1, critic: false, influencer: false } },
      { id: 'influencer', name: '网红探店', icon: '📸', desc: '今天有网红来打卡，招呼好了口碑暴涨。', weight: 1.5, minDay: 4,
        effects: { spawnMul: 1.1, deliveryMul: 1, priceMul: 1, patienceMul: 1, critic: false, influencer: true } },
      { id: 'food_fest', name: '美食节', icon: '🏆', desc: '全城美食节，食评家四出觅食，客人也愿意多花钱。', weight: 1.5, minDay: 5,
        effects: { spawnMul: 1.2, deliveryMul: 1, priceMul: 1.05, patienceMul: 1, critic: true, influencer: false } },
      { id: 'payday', name: '出粮日', icon: '💵', desc: '月尾出粮，打工仔荷包满满，吃好一点。', weight: 2, minDay: 5,
        effects: { spawnMul: 1.15, deliveryMul: 1.1, priceMul: 1.1, patienceMul: 1, critic: false, influencer: false } },
      { id: 'festival', name: '中秋佳节', icon: '🏮', desc: '过节人人开心，加价也照样帮衬。', weight: 1, minDay: 6,
        effects: { spawnMul: 1.15, deliveryMul: 1.2, priceMul: 1.2, patienceMul: 1, critic: false, influencer: false } },
      { id: 'ghost', name: '盂兰节', icon: '🕯️', desc: '街上烧衣，大家早早回家，门庭冷落。', weight: 1, minDay: 7,
        effects: { spawnMul: 0.6, deliveryMul: 1.3, priceMul: 1, patienceMul: 1.15, critic: false, influencer: false } },
      { id: 'typhoon', name: '八号风球', icon: '🌀', desc: '八号风球高挂，几乎没人出门，外卖电话响个不停。', weight: 1, minDay: 10,
        effects: { spawnMul: 0.25, deliveryMul: 3, priceMul: 1.1, patienceMul: 1.2, critic: false, influencer: false } }
    ],

    achievements: [
      { id: 'earn_1k', name: '第一桶金', icon: '💰', desc: '累计营业收入 ¥1,000', check: { type: 'earned', value: 1000 }, reward: 150 },
      { id: 'earn_10k', name: '小有积蓄', icon: '💴', desc: '累计营业收入 ¥10,000', check: { type: 'earned', value: 10000 }, reward: 500 },
      { id: 'earn_50k', name: '日进斗金', icon: '🏦', desc: '累计营业收入 ¥50,000', check: { type: 'earned', value: 50000 }, reward: 1500 },
      { id: 'earn_200k', name: '茶餐厅大亨', icon: '👑', desc: '累计营业收入 ¥200,000', check: { type: 'earned', value: 200000 }, reward: 4000 },
      { id: 'serve_50', name: '街坊熟客', icon: '🙋', desc: '累计服务 50 位客人', check: { type: 'served', value: 50 }, reward: 150 },
      { id: 'serve_300', name: '门庭若市', icon: '🚶', desc: '累计服务 300 位客人', check: { type: 'served', value: 300 }, reward: 400 },
      { id: 'serve_1000', name: '千人斩', icon: '🎊', desc: '累计服务 1,000 位客人', check: { type: 'served', value: 1000 }, reward: 1000 },
      { id: 'serve_3000', name: '全港都识', icon: '🌏', desc: '累计服务 3,000 位客人', check: { type: 'served', value: 3000 }, reward: 2500 },
      { id: 'stars_1', name: '小有名气', icon: '⭐', desc: '口碑达到 1 星', check: { type: 'stars', value: 1 }, reward: 150 },
      { id: 'stars_3', name: '排队名店', icon: '🌟', desc: '口碑达到 3 星', check: { type: 'stars', value: 3 }, reward: 800 },
      { id: 'stars_5', name: '港岛传奇', icon: '💫', desc: '口碑达到 5 星', check: { type: 'stars', value: 5 }, reward: 3000 },
      { id: 'recipes_10', name: '餐牌渐丰', icon: '📋', desc: '解锁 10 道菜', check: { type: 'recipes', value: 10 }, reward: 300 },
      { id: 'recipes_25', name: '百味俱全', icon: '📖', desc: '解锁 25 道菜', check: { type: 'recipes', value: 25 }, reward: 1000 },
      { id: 'recipes_all', name: '食神', icon: '🥢', desc: '解锁全部 89 道菜', check: { type: 'recipes', value: 89 }, reward: 5000 },
      { id: 'perfect_10', name: '手艺人', icon: '✨', desc: '亲手做出 10 次 S 级', check: { type: 'perfect', value: 10 }, reward: 200 },
      { id: 'perfect_50', name: '镬气大师', icon: '🔥', desc: '亲手做出 50 次 S 级', check: { type: 'perfect', value: 50 }, reward: 600 },
      { id: 'perfect_200', name: '厨神再世', icon: '🏅', desc: '亲手做出 200 次 S 级', check: { type: 'perfect', value: 200 }, reward: 2000 },
      { id: 'days_7', name: '捱过头七', icon: '📅', desc: '经营满 7 天', check: { type: 'days', value: 7 }, reward: 200 },
      { id: 'days_30', name: '站稳阵脚', icon: '🗓️', desc: '经营满 30 天', check: { type: 'days', value: 30 }, reward: 1000 },
      { id: 'days_100', name: '百年老店', icon: '🏯', desc: '经营满 100 天', check: { type: 'days', value: 100 }, reward: 3000 },
      { id: 'delivered_20', name: '外卖新手', icon: '🛵', desc: '完成 20 张外卖单', check: { type: 'delivered', value: 20 }, reward: 300 },
      { id: 'delivered_200', name: '外卖王', icon: '📦', desc: '完成 200 张外卖单', check: { type: 'delivered', value: 200 }, reward: 1500 },
      { id: 'staff_3', name: '有人帮手', icon: '🤝', desc: '同时雇用 3 名员工', check: { type: 'staff', value: 3 }, reward: 300 },
      { id: 'staff_6', name: '小团队', icon: '👥', desc: '同时雇用 6 名员工', check: { type: 'staff', value: 6 }, reward: 800 },
      { id: 'staff_10', name: '老板大晒', icon: '🧑‍🤝‍🧑', desc: '同时雇用 10 名员工', check: { type: 'staff', value: 10 }, reward: 2000 },
      { id: 'branch_1', name: '第一家分店', icon: '🏮', desc: '开出第一家分店', check: { type: 'branches', value: 1 }, reward: 3000 },
      { id: 'branch_3', name: '南下北上', icon: '🗺️', desc: '拥有 3 家分店', check: { type: 'branches', value: 3 }, reward: 10000 },
      { id: 'branch_5', name: '全国连锁', icon: '🏯', desc: '拥有 5 家分店', check: { type: 'branches', value: 5 }, reward: 30000 }
    ],

    dailyGoals: [
      { type: 'earn', base: 200, perDay: 45, reward: 80, text: '今日营业额达到 ¥{n}' },
      { type: 'serve', base: 7, perDay: 0.8, reward: 60, text: '今日服务 {n} 位客人' },
      { type: 'perfect', base: 2, perDay: 0.25, reward: 80, text: '亲手做出 {n} 次 S 级' },
      { type: 'noangry', base: 0, perDay: 0, reward: 100, text: '没有客人生气离开' },
      { type: 'delivery', base: 3, perDay: 0.4, reward: 90, text: '完成 {n} 张外卖单' }
    ]
  };
})();

