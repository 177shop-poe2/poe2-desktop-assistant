// 伴随提示悬浮窗逻辑：纯函数可测，UI 只读提示。
(function (root) {
  'use strict';
  function clampStep(route, i) {
    if (!route || !route.steps.length) return 0;
    return Math.max(0, Math.min(route.steps.length - 1, i | 0));
  }
  function nextStep(route, i) { return clampStep(route, i + 1); }
  function prevStep(route, i) { return clampStep(route, i - 1); }
  function progress(route, i) {
    return { current: clampStep(route, i) + 1, total: route.steps.length };
  }
  // 只读解析游戏日志文本（Client.txt）：识别等级与当前区域，不注入不读内存。
  function parseClientLog(text) {
    var level = null, area = null, m;
    var lv = /is now level (\d+)|现在(?:是)?(\d+)级|等级提升[^\d]*(\d+)/g;
    while ((m = lv.exec(text || ''))) level = +(m[1] || m[2] || m[3]);
    var ar = /You have entered ([^.]+)\.|已进入(.+?)[。\n]|进入区域[:：]\s*(.+)/g;
    while ((m = ar.exec(text || ''))) area = (m[1] || m[2] || m[3] || '').trim();
    return { level: level, area: area };
  }
  function suggestStep(route, level) {
    if (!level) return null;
    var idx = 0;
    route.steps.forEach(function (s, i) {
      var lo = parseInt(s.level, 10);
      if (!isNaN(lo) && level >= lo) idx = i;
    });
    return idx;
  }
  root.PoeGuide = { clampStep: clampStep, nextStep: nextStep, prevStep: prevStep, progress: progress,
    parseClientLog: parseClientLog, suggestStep: suggestStep };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.PoeGuide;
})(typeof window !== 'undefined' ? window : globalThis);
