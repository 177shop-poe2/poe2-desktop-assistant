// 177shop 桌面助手纯逻辑层：装备文本解析 / DPS / 抗性计算。
// 浏览器与 Node 测试共用同一份代码，保证算出来的数一致。
(function (root) {
  'use strict';

  // 三语词条：en=国际服英文（基准）/ tw=台服繁體 / cn=国服简中。
  var RES_KEYS = [
    { key: 'fire', cn: ['火焰抗性'], tw: ['火焰抗性'], en: ['Fire Resistance'] },
    { key: 'cold', cn: ['冰霜抗性', '寒冷抗性'], tw: ['冰霜抗性', '寒冷抗性'], en: ['Cold Resistance'] },
    { key: 'lightning', cn: ['闪电抗性'], tw: ['閃電抗性'], en: ['Lightning Resistance'] },
    { key: 'chaos', cn: ['混沌抗性'], tw: ['混沌抗性'], en: ['Chaos Resistance'] }
  ];

  function num(s) { var v = parseFloat(String(s).replace(/,/g, '')); return isNaN(v) ? 0 : v; }

  // 解析游戏内 Ctrl+C 复制的装备文本（英文国际服 / 繁體台服 / 简中国服）。
  function parseItem(text) {
    var lines = String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    var item = { rarity: '', name: '', base: '', itemClass: '', itemLevel: 0,
      physMin: 0, physMax: 0, ele: [], aps: 0, crit: 0, quality: 0,
      life: 0, res: { fire: 0, cold: 0, lightning: 0, chaos: 0 }, mods: [] };
    lines.forEach(function (line, i) {
      var m;
      if ((m = line.match(/^(?:物品类别|物品類別|Item Class)[:：]\s*(.+)$/))) item.itemClass = m[1];
      else if ((m = line.match(/^(?:稀有度|Rarity)[:：]\s*(.+)$/))) { item.rarity = m[1]; item.name = lines[i + 1] || ''; item.base = lines[i + 2] || ''; }
      else if ((m = line.match(/^(?:物品等级|物品等級|Item Level)[:：]\s*(\d+)/))) item.itemLevel = +m[1];
      else if ((m = line.match(/^(?:品质|品質|Quality)[:：]\s*\+?(\d+)%/))) item.quality = +m[1];
      else if ((m = line.match(/^(?:物理伤害|物理傷害|Physical Damage)[:：]\s*([\d.]+)\s*-\s*([\d.]+)/))) { item.physMin = num(m[1]); item.physMax = num(m[2]); }
      else if ((m = line.match(/^(?:火焰伤害|火焰傷害|Fire Damage)[:：]\s*([\d.]+)\s*-\s*([\d.]+)/))) item.ele.push({ type: 'fire', min: num(m[1]), max: num(m[2]) });
      else if ((m = line.match(/^(?:冰霜伤害|冰霜傷害|Cold Damage)[:：]\s*([\d.]+)\s*-\s*([\d.]+)/))) item.ele.push({ type: 'cold', min: num(m[1]), max: num(m[2]) });
      else if ((m = line.match(/^(?:闪电伤害|閃電傷害|Lightning Damage)[:：]\s*([\d.]+)\s*-\s*([\d.]+)/))) item.ele.push({ type: 'lightning', min: num(m[1]), max: num(m[2]) });
      else if ((m = line.match(/^(?:混沌伤害|混沌傷害|Chaos Damage)[:：]\s*([\d.]+)\s*-\s*([\d.]+)/))) item.ele.push({ type: 'chaos', min: num(m[1]), max: num(m[2]) });
      else if ((m = line.match(/^(?:每秒攻击次数|每秒攻擊次數|Attacks per Second)[:：]\s*([\d.]+)/))) item.aps = num(m[1]);
      else if ((m = line.match(/^(?:暴击率|暴擊率|Critical Hit Chance|Critical Strike Chance)[:：]\s*([\d.]+)%/))) item.crit = num(m[1]);
      else {
        // 词缀区：抗性 / 生命等以 +N% / +N 开头
        var hit = false;
        RES_KEYS.forEach(function (r) {
          r.cn.concat(r.tw, r.en).filter(function (v, i, a) { return a.indexOf(v) === i; }).forEach(function (label) {
            var mm = line.match(new RegExp('^\\+(\\d+)%\\s*(?:至|to)?\\s*' + label + '$')) ||
                     line.match(new RegExp('^\\+(\\d+)%\\s*' + label + '$'));
            if (mm) { item.res[r.key] += +mm[1]; hit = true; }
          });
        });
        if ((m = line.match(/^\+(\d+)\s*(?:生命上限|to maximum Life)$/))) { item.life += +m[1]; hit = true; }
        if (/^[+-]/.test(line)) item.mods.push(line);
        return hit;
      }
    });
    item.dps = weaponDps(item);
    return item;
  }

  // 武器面板 DPS：平均点伤 × 攻速；暴击期望单独给，不混进面板。
  function weaponDps(item) {
    var avg = (item.physMin + item.physMax) / 2;
    var eleAvg = 0;
    (item.ele || []).forEach(function (e) { eleAvg += (e.min + e.max) / 2; });
    var aps = item.aps || 0;
    return {
      phys: round1(avg * aps), ele: round1(eleAvg * aps),
      total: round1((avg + eleAvg) * aps),
      critExpect: item.crit ? round1((avg + eleAvg) * aps * (1 + item.crit / 100)) : null
    };
  }

  // 手填 DPS 对比（悬浮计算器）：两把武器同口径比。
  function compareWeapons(a, b) {
    var da = weaponDps(a), db = weaponDps(b);
    var diff = round1(db.total - da.total);
    return { a: da, b: db, diff: diff,
      pct: da.total ? round1(diff / da.total * 100) : 0,
      winner: diff > 0 ? 'B' : diff < 0 ? 'A' : '=' };
  }

  // 抗性达标：cap 默认 75；penalty 为战役抗性惩罚（用户自填，不写死版本数值）。
  function resistanceCheck(res, cap, penalty) {
    cap = cap == null ? 75 : cap; penalty = penalty || 0;
    var out = {};
    ['fire', 'cold', 'lightning', 'chaos'].forEach(function (k) {
      var eff = (res[k] || 0) - penalty;
      out[k] = { total: res[k] || 0, effective: eff, cap: cap,
        gap: Math.max(0, cap - eff), over: Math.max(0, eff - cap), ok: eff >= cap };
    });
    return out;
  }

  function round1(v) { return Math.round(v * 10) / 10; }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return (h ? h + ':' : '') + p(m) + ':' + p(s);
  }

  var api = { parseItem: parseItem, weaponDps: weaponDps, compareWeapons: compareWeapons,
    resistanceCheck: resistanceCheck, fmtTime: fmtTime };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PoeLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
