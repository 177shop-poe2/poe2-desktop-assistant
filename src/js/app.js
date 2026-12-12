// 主窗口逻辑。Tauri 环境走 invoke 调 Rust；浏览器预览时降级为演示模式。
(function () {
  'use strict';
  var L = window.PoeLogic;
  var invoke = window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke;
  function $(id) { return document.getElementById(id); }
  function val(id) { return parseFloat($(id).value) || 0; }

  // 页签
  document.querySelectorAll('#tabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('#tabs button').forEach(function (x) { x.classList.remove('on'); });
      document.querySelectorAll('.panel').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on'); $('tab-' + b.dataset.tab).classList.add('on');
    });
  });

  // ---- 过滤器管理器 ----
  var pendingFiles = [];
  function refreshInstalled() {
    if (!invoke) { $('installed-list').innerHTML = '<li class="muted">浏览器预览模式：桌面版里这里列游戏目录已有过滤器</li>'; return; }
    invoke('list_filters').then(function (list) {
      $('installed-list').innerHTML = list.length
        ? list.map(function (n) { return '<li>' + n.replace(/</g, '&lt;') + '</li>'; }).join('')
        : '<li class="muted">游戏目录里还没有 .filter 文件</li>';
    }).catch(function (e) { $('installed-list').textContent = '读取失败：' + e; });
  }
  if (invoke) {
    invoke('game_filter_dir').then(function (r) {
      $('game-dir').textContent = r.path;
      $('game-dir-state').textContent = r.exists ? '（已找到）' : '（目录不存在，安装时自动创建）';
    }).catch(function () { $('game-dir').textContent = '检测失败'; });
  } else {
    $('game-dir').textContent = '文档\\My Games\\Path of Exile 2';
    $('game-dir-state').textContent = '（浏览器预览）';
  }
  refreshInstalled();

  $('filter-files').addEventListener('change', function (ev) {
    pendingFiles = Array.prototype.slice.call(ev.target.files);
    $('filter-list').innerHTML = pendingFiles.map(function (f) {
      return '<li>' + f.name.replace(/</g, '&lt;') + '（' + Math.round(f.size / 1024) + ' KB）</li>';
    }).join('');
    $('filter-install').disabled = !pendingFiles.length;
  });
  $('filter-install').addEventListener('click', function () {
    if (!invoke) { $('filter-msg').textContent = '浏览器预览模式不能写游戏目录，请用桌面版。'; return; }
    var reads = pendingFiles.map(function (f) {
      return f.arrayBuffer().then(function (buf) {
        var bytes = new Uint8Array(buf), bin = '';
        for (var i = 0; i < bytes.length; i += 0x8000) {
          bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        }
        return { name: f.name, base64: btoa(bin) };
      });
    });
    Promise.all(reads).then(function (files) { return invoke('install_files', { files: files }); })
      .then(function (r) {
        $('filter-msg').textContent = '已安装 ' + r.length + ' 个文件到游戏目录，进游戏选项里选过滤器即可。';
        refreshInstalled();
      }).catch(function (e) { $('filter-msg').textContent = '安装失败：' + e; });
  });

  // ---- 计算器 ----
  function weapon(p) {
    return { physMin: val(p + '-pmin'), physMax: val(p + '-pmax'),
      ele: [{ type: 'ele', min: val(p + '-ele'), max: val(p + '-ele') }], aps: val(p + '-aps') };
  }
  function calc() {
    var c = L.compareWeapons(weapon('a'), weapon('b'));
    $('calc-result').textContent =
      'A 总 DPS ' + c.a.total + '（物理 ' + c.a.phys + ' + 元素 ' + c.a.ele + '）\n' +
      'B 总 DPS ' + c.b.total + '（物理 ' + c.b.phys + ' + 元素 ' + c.b.ele + '）\n' +
      (c.winner === '=' ? '两把面板 DPS 相同' :
        c.winner + ' 更高，高 ' + Math.abs(c.diff) + '（' + Math.abs(c.pct) + '%）');
    var rc = L.resistanceCheck(
      { fire: val('res-fire'), cold: val('res-cold'), lightning: val('res-lightning'), chaos: val('res-chaos') },
      val('res-cap') || 75, val('res-penalty'));
    var names = { fire: '火焰', cold: '冰霜', lightning: '闪电', chaos: '混沌' };
    $('res-result').textContent = Object.keys(names).map(function (k) {
      var r = rc[k];
      return names[k] + '：有效 ' + r.effective + '% / 上限 ' + r.cap + '%' +
        (r.ok ? '，达标' + (r.over ? '（溢出 ' + r.over + '%）' : '') : '，还差 ' + r.gap + '%');
    }).join('\n');
  }
  document.querySelectorAll('#tab-calc input').forEach(function (i) { i.addEventListener('input', calc); });
  calc();
  $('open-calc-overlay').addEventListener('click', function () { openOverlay('calc'); });
  $('open-timer-overlay').addEventListener('click', function () { openOverlay('timer'); });
  $('open-guide-overlay').addEventListener('click', function () { openOverlay('guide'); });
  function openOverlay(kind) {
    if (invoke) invoke('open_overlay', { kind: kind }).catch(function (e) { alert('打开悬浮窗失败：' + e); });
    else window.open('overlay.html#' + kind, '_blank', 'width=360,height=420');
  }

  // ---- 计时 ----
  var t0 = 0, elapsed = 0, running = false, laps = [], tick = null;
  function drawTimer() {
    var cur = elapsed + (running ? Date.now() - t0 : 0);
    $('timer-display').textContent = L.fmtTime(cur / 1000);
  }
  $('timer-start').addEventListener('click', function () {
    running = !running;
    if (running) { t0 = Date.now(); tick = setInterval(drawTimer, 250); }
    else { elapsed += Date.now() - t0; clearInterval(tick); }
    drawTimer();
  });
  $('timer-lap').addEventListener('click', function () {
    var cur = elapsed + (running ? Date.now() - t0 : 0);
    laps.push(cur);
    $('timer-laps').innerHTML = laps.map(function (v, i) {
      var seg = v - (laps[i - 1] || 0);
      return '<li>第 ' + (i + 1) + ' 章打点 ' + L.fmtTime(v / 1000) + '（本章 ' + L.fmtTime(seg / 1000) + '）</li>';
    }).join('');
  });
  $('timer-reset').addEventListener('click', function () {
    running = false; elapsed = 0; laps = []; clearInterval(tick);
    $('timer-laps').innerHTML = ''; drawTimer();
  });

  // ---- 剪贴板解析 ----
  function showItem(text) {
    var it = L.parseItem(text);
    if (!it.rarity && !it.dps.total) { $('clip-result').textContent = '没解析出装备：请先在游戏里对装备按 Ctrl+C 再读取。'; return; }
    var lines = [(it.name || '未命名') + (it.base ? ' · ' + it.base : '') + (it.rarity ? '（' + it.rarity + '）' : '')];
    if (it.dps.total) lines.push('面板 DPS ' + it.dps.total + '（物理 ' + it.dps.phys + ' + 元素 ' + it.dps.ele + '，攻速 ' + it.aps + '）');
    if (it.crit) lines.push('暴击率 ' + it.crit + '%，暴击期望 DPS 约 ' + it.dps.critExpect);
    var res = [];
    if (it.res.fire) res.push('火抗 +' + it.res.fire + '%');
    if (it.res.cold) res.push('冰抗 +' + it.res.cold + '%');
    if (it.res.lightning) res.push('电抗 +' + it.res.lightning + '%');
    if (it.res.chaos) res.push('混沌抗 +' + it.res.chaos + '%');
    if (res.length) lines.push(res.join(' · '));
    if (it.life) lines.push('生命上限 +' + it.life);
    if (it.itemLevel) lines.push('物品等级 ' + it.itemLevel);
    $('clip-result').textContent = lines.join('\n');
  }
  $('clip-parse').addEventListener('click', function () { showItem($('clip-text').value); });
  $('clip-read').addEventListener('click', function () {
    var done = function (text) { $('clip-text').value = text || ''; showItem(text || ''); };
    if (invoke) {
      invoke('read_clipboard').then(done).catch(function (e) { $('clip-result').textContent = '读取剪贴板失败：' + e; });
    } else if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(done).catch(function () {
        $('clip-result').textContent = '浏览器不允许读剪贴板，请手动粘贴到下面文本框。';
      });
    } else $('clip-result').textContent = '请手动粘贴到下面文本框。';
  });
})();
