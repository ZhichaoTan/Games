// node cafe/tests/data.test.js
// The game's data (dishes, guests, staff, upgrades, cities, events, achievements) is well formed, every cooking step is one the
// mini-games can run and finish, and the art can draw every kind of guest and staff member in every mood.
globalThis.window = globalThis;
require('../src/data.js');
require('../src/minigames.js');
require('../src/art.js');
const D = globalThis.GAME_DATA, MG = globalThis.Minigames, Art = globalThis.Art;
let fails = 0, passes = 0;
function ok(cond, msg) { if (cond) passes++; else { fails++; console.log('FAIL', msg); } }
const uniq = (list, what) => { const ids = list.map(x => x.id); ok(new Set(ids).size === ids.length && ids.every(x => typeof x === 'string' && x), what + ' ids are unique'); };
const num = v => typeof v === 'number' && isFinite(v);
const str = v => typeof v === 'string' && v.length > 0;
const C = D.config;

// ---- config ----
ok(C.startMoney > 0 && C.dayLength > 30 && C.startTables >= 1 && C.maxTables >= C.startTables, 'the starting shop makes sense');
ok(C.repStars.length === 6 && C.repStars.every((v, i) => i === 0 ? v === 0 : v > C.repStars[i - 1]), 'six star levels, each needing more reputation');
ok(C.titles.length === 6 && C.titles.every((t, i) => t.stars === i && str(t.name)), 'a shop title for each star level');
ok(C.delivery.platforms.length >= 1 && C.delivery.platforms[0].cost === 0, 'delivery starts with a free platform');
uniq(C.delivery.platforms, 'delivery platform');
ok(new Set(C.staffNames).size === C.staffNames.length && C.staffNames.length >= 20, 'staff names do not repeat');

// ---- cities ----
uniq(D.cities, 'city');
ok(D.cities[0].cost === 0 && D.cities[0].needBranches === 0, 'the first city is free');
ok(D.cities.every((c, i) => i === 0 || (c.cost > D.cities[i - 1].cost && c.needBranches === i)), 'cities unlock in order, each dearer than the last');
ok(D.cities.filter(c => c.capital).length === 1 && D.cities[D.cities.length - 1].capital, 'the last city is the capital');
ok(C.chainGoal.branches === D.cities.length - 1, 'the chain goal is a branch in every other city');
const cityIds = new Set(D.cities.map(c => c.id));

// ---- equipment ----
uniq(D.equipment, 'equipment');
const equipIds = new Set(D.equipment.map(e => e.id));
ok(D.equipment.every(e => e.cost > 0 && e.stars >= 0 && e.stars <= 5 && str(e.name) && str(e.icon)), 'equipment has a price and a star level');

// ---- recipes ----
uniq(D.recipes, 'recipe');
ok(new Set(D.recipes.map(r => r.name)).size === D.recipes.length, 'dish names do not repeat');
const TYPES = ['chop', 'timing', 'stir', 'sequence', 'shake', 'pour', 'simmer', 'swipe', 'pick', 'bake'];
const NEED = {
  chop: s => s.taps >= 1 && s.time > 0 && str(s.item),
  timing: s => s.rounds >= 1 && s.speed > 0 && s.zone > 0 && s.perfect > 0 && s.perfect <= s.zone,
  stir: s => s.turns >= 1 && s.time > 0 && str(s.item),
  sequence: s => Array.isArray(s.items) && s.items.length >= 2 && s.items.length <= 10 && s.items.every(str) && Array.isArray(s.decoys) && s.decoys.every(str) && s.time > 0,
  shake: s => s.count >= 1 && s.time > 0 && str(s.item),
  pour: s => s.target > 0.1 && s.target < 0.95 && s.tolerance > 0 && s.speed > 0 && /^#[0-9a-f]{6}$/i.test(s.color),
  simmer: s => s.duration > 0 && s.zone > 0 && s.zone < 0.8 && s.drift >= 0,
  swipe: s => Array.isArray(s.pattern) && s.pattern.length >= 2 && s.pattern.length <= 16 && s.pattern.every(d => ['up', 'down', 'left', 'right'].includes(d)) && s.time > 0,
  pick: s => str(s.target) && s.need >= 1 && Array.isArray(s.decoys) && s.decoys.length >= 1 && !s.decoys.includes(s.target) && s.time > 0 && s.speed > 0,
  bake: s => s.duration > 0 && s.window > 0 && str(s.item),
};
let steps = 0;
for (const r of D.recipes) {
  const tag = 'recipe ' + r.id;
  ok(str(r.name) && str(r.icon) && str(r.desc) && str(r.cuisine), tag + ' has a name, an icon, a line of text and a cuisine');
  ok(r.kind === 'food' || r.kind === 'drink', tag + ' is food or a drink');
  ok([1, 2, 3, 4].includes(r.tier), tag + ' has a tier');
  ok(num(r.price) && num(r.cost) && r.cost > 0 && r.price > r.cost, tag + ' sells for more than it costs');
  ok(num(r.chefTime) && r.chefTime > 0, tag + ' has a cooking time for staff');
  ok(r.equip === null || equipIds.has(r.equip), tag + ' needs equipment that exists');
  ok(r.research === null || (r.research.cost >= 0 && r.research.stars >= 0 && r.research.stars <= 5), tag + ' has a sound research price');
  ok(r.region === undefined || cityIds.has(r.region), tag + ' belongs to a city that exists');
  ok(Array.isArray(r.steps) && r.steps.length >= 1 && r.steps.length <= 5, tag + ' has one to five steps');
  for (const s of r.steps) {
    steps++;
    const t = tag + ' step "' + s.label + '"';
    ok(TYPES.includes(s.type) && str(s.label), t + ' is a known kind of step with a label');
    ok(TYPES.includes(s.type) && NEED[s.type](s), t + ' has the settings its mini-game needs');
    for (const ease of [0, 0.1, 0.2, 0.3]) {
      const e = MG._effective(s, ease);
      ok(e.type === s.type && Object.values(e).every(v => typeof v === 'string' || (num(v) && v >= 0)), t + ' has usable numbers at ease ' + ease);
      // the time allowed must cover the fastest a person can do it (the engine stretches it when the data is too tight)
      if (s.type === 'chop') ok(e.time >= e.need / MG._limits.chopRate, t + ' can be chopped in time');
      if (s.type === 'stir') ok(e.time >= e.need / MG._limits.stirRate, t + ' can be stirred in time');
      if (s.type === 'shake') ok(e.time >= e.need / MG._limits.shakeRate, t + ' can be shaken in time');
      if (s.type === 'swipe') ok(e.time >= e.moves * MG._limits.swipeSec, t + ' can be swiped in time');
      if (s.type === 'sequence') ok(e.time >= e.items * MG._limits.seqSec, t + ' can be put together in time');
      if (s.type === 'pick') { const plan = MG._pickPlan(e.need, e.time, e.speed, 300, () => 0.5); ok(plan.targets >= e.need + 1 && plan.useful >= plan.targets, t + ' sends enough of the wanted item down the belt'); }
    }
    ok(str(MG.describe(s)), t + ' can be described');
  }
}
const start = D.recipes.filter(r => !r.research);
ok(start.length >= 2 && start.length <= C.startMenuSlots && start.some(r => r.kind === 'food') && start.some(r => r.kind === 'drink') && start.every(r => !r.equip && !r.region),
  'the opening menu fits the menu board and has food and a drink that need nothing bought');
ok(D.recipes.filter(r => r.equip).every(r => r.research), 'dishes that need equipment are researched, not given');
for (const id of equipIds) ok(D.recipes.some(r => r.equip === id), 'equipment ' + id + ' unlocks at least one dish');
for (const c of D.cities.slice(1)) ok(D.recipes.some(r => r.region === c.id), 'city ' + c.id + ' has dishes of its own');

// ---- guests and staff, and their drawings ----
uniq(D.customers, 'guest');
for (const c of D.customers) {
  ok(str(c.name) && c.patience > 0 && c.budget > 0 && c.tipRate >= 0 && c.drinkChance >= 0 && c.drinkChance <= 1 && c.weight >= 0 && c.minStars >= 0 && c.minStars <= 5,
    'guest ' + c.id + ' has sound numbers');
  ok(Array.isArray(c.group) && c.group[0] >= 1 && c.group[1] >= c.group[0] && c.group[1] <= 4, 'guest ' + c.id + ' comes in a party of one to four');
  ok(Art.types.includes(c.id), 'guest ' + c.id + ' has a drawing of its own');
}
uniq(D.staff, 'staff');
for (const s of D.staff) {
  ok(str(s.name) && s.hireCost > 0 && s.maxCount >= 1 && s.levels.length >= 2 && s.levels[0].upgradeCost === 0, 'staff ' + s.id + ' can be hired and trained');
  ok(s.levels.every((l, i) => i === 0 || (l.wage > s.levels[i - 1].wage && l.upgradeCost > s.levels[i - 1].upgradeCost)), 'staff ' + s.id + ' costs more at each level');
  ok(Art.staffTypes.includes(s.role), 'staff ' + s.id + ' has a drawing of its own');
}
for (const type of Art.types.concat(Art.staffTypes)) for (const mood of Art.moods) for (const seed of [1, 7, 4242]) {
  const svg = Art.person({ seed, type, mood, size: 40 });
  ok(/^<svg [^>]*viewBox="0 0 64 72"[\s\S]*<\/svg>$/.test(svg) && !/NaN|undefined/.test(svg), 'drawing of ' + type + ' (' + mood + ', seed ' + seed + ')');
}
ok(Art.person({ seed: 5, type: 'waiter', mood: 'happy' }) === Art.person({ seed: 5, type: 'waiter', mood: 'happy' }), 'the same seed draws the same person');
for (let i = 0; i < 4; i++) ok(/^<svg /.test(Art.tableDeco(i)), 'table decoration ' + i);

// ---- upgrades, events, achievements, goals ----
uniq(D.upgrades, 'upgrade');
ok(new Set(D.upgrades.map(u => u.effect)).size === D.upgrades.length, 'each upgrade changes a different thing');
for (const u of D.upgrades) ok(u.levels.length >= 1 && u.levels.every((l, i) => l.cost > 0 && (i === 0 || (l.cost > u.levels[i - 1].cost && l.value > u.levels[i - 1].value))), 'upgrade ' + u.id + ' gets dearer and better');
const tables = D.upgrades.find(u => u.effect === 'tables');
ok(tables.levels[tables.levels.length - 1].value === C.maxTables && tables.levels[0].value > C.startTables, 'the table upgrade ends at the most tables the hall can hold');
uniq(D.events, 'event');
ok(D.events[0].id === 'normal' && D.events.every(e => e.weight > 0 && e.minDay >= 1 && ['spawnMul', 'deliveryMul', 'priceMul', 'patienceMul'].every(k => e.effects[k] > 0)), 'events have weights and sound effects');
uniq(D.achievements, 'achievement');
const ACH = ['earned', 'served', 'stars', 'recipes', 'perfect', 'days', 'delivered', 'staff', 'branches'];
ok(D.achievements.every(a => ACH.includes(a.check.type) && a.check.value > 0 && a.reward > 0 && str(a.name) && str(a.desc)), 'achievements check something the game counts');
const all = D.achievements.find(a => a.id === 'recipes_all');
ok(all.check.value === D.recipes.length && all.desc.includes(String(D.recipes.length)), 'the "every dish" achievement asks for every dish, and says the right number');
ok(D.achievements.filter(a => a.check.type === 'branches').every(a => a.check.value <= D.cities.length - 1), 'branch achievements can be reached');
ok(D.achievements.filter(a => a.check.type === 'staff').every(a => a.check.value <= D.staff.reduce((n, s) => n + s.maxCount, 0)), 'staff achievements can be reached');
ok(D.dailyGoals.every(g => ['earn', 'serve', 'perfect', 'noangry', 'delivery'].includes(g.type) && g.reward > 0 && str(g.text)), 'daily goals are of a known kind');

console.log(`${D.recipes.length} dishes, ${steps} cooking steps`);
console.log(`${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
