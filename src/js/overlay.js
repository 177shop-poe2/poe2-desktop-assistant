// 悬浮窗：#calc 计算器 / #timer 计时，置顶由 Rust 窗口属性保证。
(function () {
  'use strict';
  var L = window.PoeLogic;
  function $(id) { return document.getElementById(id); }
  var kind = window.__OVERLAY_KIND__ || (location.hash || '#calc').slice(1);
  var boot = $('overlay-boot'); if (boot) boot.hidden = true;
  if (kind === 'guide') {
    $('overlay-guide').hidden = false;
    var routes = window.PoeGuideData.routes, G = window.PoeGuide;
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem('poe-guide') || '{}'); } catch (e) {}
    var route = routes.filter(function (r) { return r.id === saved.route; })[0] || routes[0];
    var step = G.clampStep(route, saved.step || 0);
    var sel = $('og-route');
    sel.innerHTML = routes.map(function (r) { return '<option value="' + r.id + '">' + r.name + '</option>'; }).join('');
    sel.value = route.id;
    function drawGuide() {
      var s = route.steps[step], p = G.progress(route, step);
      $('og-progress').textContent = s.act + ' · 等级 ' + s.level + ' · 第 ' + p.current + '/' + p.total + ' 步';
      $('og-title').textContent = s.title;
      $('og-body').textContent = '去哪：' + s.go + '\n奖励：' + s.reward + '\n技能连接：' + s.link +
        '\n宝石点什么：' + (s.gems || s.link) + '\n提示：' + s.tip;
      try { localStorage.setItem('poe-guide', JSON.stringify({ route: route.id, step: step })); } catch (e) {}
    }
    sel.addEventListener('change', function () {
      route = routes.filter(function (r) { return r.id === sel.value; })[0] || routes[0];
      step = 0; drawGuide();
    });
    $('og-next').addEventListener('click', function () { step = G.nextStep(route, step); drawGuide(); });
    $('og-prev').addEventListener('click', function () { step = G.prevStep(route, step); drawGuide(); });
    $('og-hide').addEventListener('click', function () {
      if (window.__TAURI__ && window.__TAURI__.window) window.__TAURI__.window.getCurrentWindow().hide();
    });
    // 全局快捷键事件由 Rust 转发：guide-next / guide-prev
    if (window.__TAURI__ && window.__TAURI__.event) {
      window.__TAURI__.event.listen('guide-next', function () { step = G.nextStep(route, step); drawGuide(); });
      window.__TAURI__.event.listen('guide-prev', function () { step = G.prevStep(route, step); drawGuide(); });
    }
    var suggested = null;
    $('og-detect').addEventListener('click', function () {
      var invoke = window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke;
      if (!invoke) { $('og-detected').textContent = '浏览器预览不能读日志，请用桌面版。'; return; }
      invoke('read_client_log').then(function (text) {
        var r = G.parseClientLog(text);
        suggested = G.suggestStep(route, r.level);
        $('og-detected').textContent = '识别：' + (r.level ? r.level + '级' : '等级未知') +
          (r.area ? ' · ' + r.area : ' · 区域未知');
        $('og-jump').hidden = suggested === null || suggested === step;
      }).catch(function (e) { $('og-detected').textContent = String(e); });
    });
    $('og-jump').addEventListener('click', function () {
      if (suggested !== null) { step = suggested; $('og-jump').hidden = true; drawGuide(); }
    });
    drawGuide();
  } else if (kind === 'timer') {
    $('overlay-timer').hidden = false;
    var t0 = 0, elapsed = 0, running = false, laps = [], tick = null;
    function draw() { $('ot-display').textContent = L.fmtTime((elapsed + (running ? Date.now() - t0 : 0)) / 1000); }
    $('ot-start').addEventListener('click', function () {
      running = !running;
      if (running) { t0 = Date.now(); tick = setInterval(draw, 250); }
      else { elapsed += Date.now() - t0; clearInterval(tick); }
      draw();
    });
    $('ot-lap').addEventListener('click', function () {
      var cur = elapsed + (running ? Date.now() - t0 : 0); laps.push(cur);
      $('ot-laps').innerHTML = laps.map(function (v, i) {
        return '<li>' + L.fmtTime(v / 1000) + '（本章 ' + L.fmtTime((v - (laps[i - 1] || 0)) / 1000) + '）</li>';
      }).join('');
    });
    $('ot-reset').addEventListener('click', function () {
      running = false; elapsed = 0; laps = []; clearInterval(tick); $('ot-laps').innerHTML = ''; draw();
    });
  } else {
    $('overlay-calc').hidden = false;
    function parseRange(s) {
      var m = String(s || '').match(/([\d.]+)\s*-\s*([\d.]+)/);
      return m ? { physMin: +m[1], physMax: +m[2] } : { physMin: 0, physMax: 0 };
    }
    function calc() {
      var a = parseRange($('oa-range').value), b = parseRange($('ob-range').value);
      a.ele = []; b.ele = [];
      a.aps = parseFloat($('oa-aps').value) || 0; b.aps = parseFloat($('ob-aps').value) || 0;
      var c = L.compareWeapons(a, b);
      $('overlay-result').textContent = 'A ' + c.a.total + ' DPS · B ' + c.b.total + ' DPS' +
        (c.winner === '=' ? '' : '\n' + c.winner + ' 高 ' + Math.abs(c.diff) + '（' + Math.abs(c.pct) + '%）');
    }
    document.querySelectorAll('#overlay-calc input').forEach(function (i) { i.addEventListener('input', calc); });
    calc();
  }
})();
