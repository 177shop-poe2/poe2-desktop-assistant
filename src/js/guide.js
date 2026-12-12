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
  root.PoeGuide = { clampStep: clampStep, nextStep: nextStep, prevStep: prevStep, progress: progress };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.PoeGuide;
})(typeof window !== 'undefined' ? window : globalThis);
