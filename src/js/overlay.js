// 悬浮窗：#calc 计算器 / #timer 计时，置顶由 Rust 窗口属性保证。
(function () {
  'use strict';
  var L = window.PoeLogic;
  function $(id) { return document.getElementById(id); }
  var kind = (location.hash || '#calc').slice(1);
  if (kind === 'timer') {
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
