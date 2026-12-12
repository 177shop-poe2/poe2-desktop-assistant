// node tests/logic.test.js —— 纯逻辑自测，无依赖。
const assert = require('assert');
const L = require('../src/js/logic.js');

const cn = `物品类别: 弩
稀有度: 稀有
风暴之弦
重型弩
--------
品质: +20%
物理伤害: 40-80
火焰伤害: 10-30
暴击率: 5.00%
每秒攻击次数: 1.50
--------
物品等级: 65
--------
+35% 火焰抗性
+28% 闪电抗性
+72 生命上限`;
const it = L.parseItem(cn);
assert.strictEqual(it.rarity, '稀有');
assert.strictEqual(it.name, '风暴之弦');
assert.strictEqual(it.dps.phys, 90);        // 60*1.5
assert.strictEqual(it.dps.ele, 30);         // 20*1.5
assert.strictEqual(it.dps.total, 120);
assert.strictEqual(it.res.fire, 35);
assert.strictEqual(it.res.lightning, 28);
assert.strictEqual(it.life, 72);

const en = `Item Class: Crossbows
Rarity: Rare
Storm String
Heavy Crossbow
--------
Physical Damage: 40-80
Attacks per Second: 1.50
--------
+35% to Fire Resistance
+72 to maximum Life`;
const it2 = L.parseItem(en);
assert.strictEqual(it2.dps.total, 90);
assert.strictEqual(it2.res.fire, 35);
assert.strictEqual(it2.life, 72);

const cmp = L.compareWeapons(
  { physMin: 40, physMax: 80, ele: [], aps: 1.5 },
  { physMin: 50, physMax: 90, ele: [], aps: 1.5 });
assert.strictEqual(cmp.winner, 'B');
assert.strictEqual(cmp.diff, 15);

const rc = L.resistanceCheck({ fire: 110, cold: 60, lightning: 75, chaos: 0 }, 75, 30);
assert.strictEqual(rc.fire.effective, 80);
assert.strictEqual(rc.fire.ok, true);
assert.strictEqual(rc.cold.gap, 45);
assert.strictEqual(L.fmtTime(3661), '1:01:01');
assert.strictEqual(L.fmtTime(65), '01:05');

const tw = `物品類別: 弩
稀有度: 稀有
風暴之弦
重型弩
--------
品質: +20%
物理傷害: 40-80
閃電傷害: 10-30
暴擊率: 5.00%
每秒攻擊次數: 1.50
--------
物品等級: 65
--------
+35% 火焰抗性
+28% 閃電抗性
+72 生命上限`;
const it3 = L.parseItem(tw);
assert.strictEqual(it3.itemClass, '弩');
assert.strictEqual(it3.rarity, '稀有');
assert.strictEqual(it3.name, '風暴之弦');
assert.strictEqual(it3.itemLevel, 65);
assert.strictEqual(it3.quality, 20);
assert.strictEqual(it3.dps.phys, 90);
assert.strictEqual(it3.dps.ele, 30);
assert.strictEqual(it3.dps.total, 120);
assert.strictEqual(it3.crit, 5);
assert.strictEqual(it3.res.fire, 35);
assert.strictEqual(it3.res.lightning, 28);
assert.strictEqual(it3.life, 72);

console.log('ALL PASS');

// 伴随提示路线
const GD = require('../src/js/guide-data.js');
const G = require('../src/js/guide.js');
assert.strictEqual(GD.routes[0].id, 'monk');
assert.ok(GD.routes[0].steps.length >= 10);
assert.ok(GD.routes[0].steps[1].link.includes('集中范围'));
assert.strictEqual(G.nextStep(GD.routes[0], 0), 1);
assert.strictEqual(G.prevStep(GD.routes[0], 0), 0);
assert.strictEqual(G.clampStep(GD.routes[0], 999), GD.routes[0].steps.length - 1);
console.log('GUIDE PASS');
const parsed = G.parseClientLog('x is now level 12\ny You have entered The Red Vale.\nz is now level 14');
assert.strictEqual(parsed.level, 14);
assert.strictEqual(parsed.area, 'The Red Vale');
assert.strictEqual(G.suggestStep(GD.routes[0], 14), 3);
assert.ok(GD.routes.length >= 8);
console.log('LOG PASS');
