// 伴随提示路线数据：内容与版式分离。只读提示，不读游戏内存、不自动化。
// 数值/奖励随版本可能调整，以游戏内实际为准；未实测强度不宣称。
(function (root) {
  'use strict';
  var monk = [
    { act: '第一章', level: '1-6', title: '海滩醒来，拿起长杖', go: '跟主线进营地，路上怪能绕就绕', reward: '主线技能宝石', link: '冰川之刺（Glacial Cascade）先单用', gems: '技能：长杖打击过渡 → 冰川之刺；辅助：暂无，先攒', tip: '设置→界面开怪物血条；过滤器先装好' },
    { act: '第一章', level: '6-10', title: '冰凌座 + 冰川之刺', go: '清营地周边图，支线顺路做', reward: '辅助宝石选择', link: '冰川之刺 + 冰冷同调 + 集中范围', gems: '技能：冰川之刺+冰凌座；辅助：冰冷同调、集中范围（优先顺序）', tip: '冰凌座丢怪群，退半步用冰川之刺末端打爆它' },
    { act: '第一章', level: '10-14', title: '别插连击终结到主攻', go: '推进主线，装备优先生命+抗性', reward: '永久奖励支线别漏', link: '主攻保持三连；连击终结先放仓库', gems: '辅助：保持冰冷同调+集中范围；连击终结不插主攻（要攒连击锁技能）', tip: '连击终结要攒连击才能放，插主攻会锁技能' },
    { act: '第一章', level: '14-18', title: '打完第一章 Boss', go: '抗性不够先刷一圈再进 Boss', reward: '进第二章', link: '补武技加速类辅助（有就上）', gems: '技能：补位移/保命技能；辅助：武技加速类有就上', tip: '属性主敏捷、副智力，力量别点' },
    { act: '第二章', level: '18-26', title: '沙漠推进，抗性优先', go: '主线优先，支线只做顺路的永久奖励', reward: '技能/辅助宝石', link: '冰川之刺四连成型', gems: '辅助：四连加冰冷穿透/元素增伤类；技能：增益光环开一个', tip: '冰冷穿透有就加；移速鞋看到就换' },
    { act: '第二章', level: '26-32', title: '第二章 Boss 前检查', go: '生命、抗性、药水都看一遍', reward: '进第三章', link: '光环/增益技能开起来', gems: '辅助：不换核心三连，缺抗先换装备不换宝石', tip: '打不过先刷等级，别硬磕' },
    { act: '第三章', level: '32-42', title: '丛林图，升华试炼', go: '做升华试炼拿升华点', reward: '升华天赋', link: '五连目标：同调+集中范围+加速+穿透', gems: '技能：升华后补触发/增益；辅助：五连加暴击类', tip: '升华选冰系/暴击方向' },
    { act: '第三章', level: '42-50', title: '第三章收尾', go: '补齐抗性再打 Boss', reward: '进第四章', link: '武器点伤优先于其他词缀', gems: '辅助：武器点伤优先，宝石等级跟上人物等级', tip: '通货先别乱花，留给关键装备' },
    { act: '第四章', level: '50-58', title: '群岛推进', go: '主线+顺路支线', reward: '永久奖励/宝石', link: '六连预备，辅助按掉落调整', gems: '辅助：六连预备，穿透/加速/暴击三类齐', tip: '抗性惩罚后重新检查抗性' },
    { act: '第五章', level: '58-66', title: '第五章推进', go: '等级跟不上就刷图补级', reward: '进第六章', link: '暴击率/暴击伤害开始堆', gems: '技能：光环与诅咒按魔力保留调整', tip: '生命词缀别为了伤害全丢' },
    { act: '第六章', level: '66-72', title: '第六章收尾进终局', go: '打完战役进地图系统', reward: '终局开启', link: '六连成型再进图', gems: '辅助：六连成型再进终局', tip: '进图前抗性尽量拉满' },
    { act: '终局', level: '72+', title: '地图开荒', go: '低阶图刷装备与通货', reward: '通货/装备', link: '按本站 BD 攻略调整连接', gems: '按本站 BD 攻略微调连接，未实测不宣称强度', tip: '搬砖看刷图时薪，别只看单图收益' }
  ];
  var generic = monk.map(function (s) {
    return { act: s.act, level: s.level, title: s.title.replace('冰川之刺', '主攻技能'), go: s.go, reward: s.reward,
      link: '主攻技能 + 增伤/加速辅助优先', tip: '抗性与生命优先，技能随时可换不锁死' };
  });
  var classes = [
    ['warrior','战士','主攻：重击/猛击类；辅助：近战增伤+范围/加速'],
    ['witch','女巫','主攻：召唤/混沌类；辅助：召唤增伤+持续时间'],
    ['ranger','游侠','主攻：闪电箭/毒箭类；辅助：投射物+元素增伤'],
    ['mercenary','佣兵','主攻：弩箭技能；辅助：装填/投射物增伤'],
    ['sorceress','法师','主攻：火球/电弧类；辅助：施法加速+元素增伤'],
    ['duelist','决斗者','主攻：近战/投射物按武器；辅助：加速+增伤'],
    ['shadow','暗影','主攻：陷阱/匕首类；辅助：陷阱增伤+暴击'],
    ['generic','通用','主攻技能 + 增伤/加速辅助优先']
  ];
  root.PoeGuideData = {
    routes: [{ id: 'monk', name: '僧侣 · 冰川之刺', steps: monk }].concat(
      classes.map(function (c) {
        return { id: c[0], name: c[1] + ' · 开荒路线', steps: generic.map(function (st) {
          return Object.assign({}, st, { gems: c[2] + '（低级先点主攻，辅助按掉落顺序补）' });
        }) };
      }))
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.PoeGuideData;
})(typeof window !== 'undefined' ? window : globalThis);
