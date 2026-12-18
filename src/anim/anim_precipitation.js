(function () {
  var G = window.GEO;
  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';

  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function pill(ctx, text, x, y, bg, fg, size) {
    size = Math.max(13, size || 13);
    ctx.save();
    ctx.font = 'bold ' + size + 'px ' + FONT;
    var tw = ctx.measureText(text).width;
    var pw = tw + 14, ph = size + 8;
    rrect(ctx, x - pw / 2, y - ph / 2, pw, ph, ph / 2);
    ctx.fillStyle = bg || 'rgba(255,255,255,0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = fg || '#1e293b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  var RAIN_TYPES = {
    all_wet: { name: '全年多雨型（新加坡）', vals: [240, 170, 190, 180, 170, 160, 155, 175, 170, 195, 250, 285], desc: '赤道附近全年高温多雨，每个月降水量都很丰沛！' },
    sum_wet: { name: '夏季多雨型（北京）', vals: [3, 6, 9, 22, 35, 78, 185, 165, 50, 22, 8, 2], desc: '降水集中在夏季（7~8月），冬季寒冷干燥，季节变化大！' },
    win_wet: { name: '冬季多雨型（罗马）', vals: [85, 75, 68, 60, 45, 25, 15, 22, 65, 110, 115, 98], desc: '地中海气候特色：夏季炎热干燥，冬季温和多雨！' },
    all_dry: { name: '全年少雨型（开罗）', vals: [5, 4, 4, 2, 1, 0, 0, 0, 1, 2, 4, 6], desc: '沙漠地区全年降水极少，气候非常干旱！' }
  };

  var DIST_RULES = [
    { id: 'equator', label: '赤道多、两极少', desc: '赤道附近气温高、上升气流强，降水丰富（多在2000mm以上）；两极气温低，降水稀少。' },
    { id: 'tropic', label: '回归线东多西少', desc: '南北回归线附近：大陆东岸受海洋暖湿气流影响降水多，大陆西岸受副热带高压控制降水少（多沙漠）。' },
    { id: 'midlat', label: '中纬度沿海多、内陆少', desc: '中纬度地区：沿海地区距海近、水汽充足降水多；内陆地区距海远、水汽难以到达降水少。' },
    { id: 'extreme', label: '世界雨极与干极', desc: '世界“雨极”：印度乞拉朋齐（迎风坡年降水超11000mm）；世界“干极”：智利阿塔卡马沙漠！' }
  ];

  GEO.anims.register('precipitation', {
    title: '降水的变化与分布',
    create: function (el, opts) {
      opts = opts || {};
      el.innerHTML = '';
      var root = G.util.el('div', 'an-precip-root');
      root.style.cssText = 'font-family:' + FONT + ';color:#1e293b;user-select:none;';
      el.appendChild(root);

      var STEPS = [
        { id: 'form', label: '☁️ 降水的形成' },
        { id: 'chart', label: '📊 降水量柱状图' },
        { id: 'types', label: '⛰️ 地形雨' },
        { id: 'distribution', label: '🗺️ 世界降水分布' }
      ];
      var step = STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'form';

      var tabBar = G.util.el('div', 'an-precip-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);
      var tabBtns = {};
      STEPS.forEach(function (s) {
        var b = G.util.el('button', 'an-precip-tab', s.label);
        b.style.cssText = 'border:none;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';';
        b.onclick = function () { setStep(s.id); };
        tabBar.appendChild(b);
        tabBtns[s.id] = b;
      });

      var cvWrap = G.util.el('div', 'an-precip-cv');
      cvWrap.style.cssText = 'border-radius:12px;overflow:hidden;background:#e8f4fd;border:1px solid #d5e6f5;';
      root.appendChild(cvWrap);
      var cv = G.util.canvas(cvWrap, 0.58, 460);

      var ctrl = G.util.el('div', 'an-precip-ctrl');
      ctrl.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:8px;padding:8px 12px;background:#f4f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrl);

      var cap = G.util.el('div', 'an-precip-cap');
      cap.style.cssText = 'margin-top:8px;padding:8px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.5;color:#334155;';
      root.appendChild(cap);

      var state = {
        formT: 0.7,
        playing: true,
        chartKey: 'sum_wet',
        selMonth: 6, // 0..11
        distRule: 'equator',
        time: 0
      };
      var sliderEl = null, playBtnEl = null;

      function btnStyle(active) {
        return 'border:none;border-radius:8px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';' +
          (active ? 'background:#2563eb;color:#fff;' : 'background:#e2e8f0;color:#334155;');
      }

      function buildControls() {
        ctrl.innerHTML = '';
        sliderEl = null; playBtnEl = null;
        if (step === 'form') {
          playBtnEl = G.util.el('button', '', state.playing ? '⏸ 暂停' : '▶ 播放');
          playBtnEl.style.cssText = btnStyle(true);
          playBtnEl.onclick = function () { state.playing = !state.playing; playBtnEl.textContent = state.playing ? '⏸ 暂停' : '▶ 播放'; };
          var lbl = G.util.el('span', '', '阶段进度：');
          sliderEl = G.util.el('input');
          sliderEl.type = 'range'; sliderEl.min = 0; sliderEl.max = 100; sliderEl.value = Math.round(state.formT * 100);
          sliderEl.style.cssText = 'flex:1;min-width:110px;accent-color:#0284c7;';
          sliderEl.oninput = function () { state.formT = sliderEl.value / 100; state.playing = false; playBtnEl.textContent = '▶ 播放'; updateCaption(); };
          ctrl.appendChild(playBtnEl); ctrl.appendChild(lbl); ctrl.appendChild(sliderEl);
        } else if (step === 'chart') {
          [['all_wet', '全年多雨'], ['sum_wet', '夏季多雨'], ['win_wet', '冬季多雨'], ['all_dry', '全年少雨']].forEach(function (it) {
            var b = G.util.el('button', '', it[1]);
            b.style.cssText = btnStyle(state.chartKey === it[0]);
            b.onclick = function () { state.chartKey = it[0]; buildControls(); updateCaption(); };
            ctrl.appendChild(b);
          });
        } else if (step === 'types') {
          playBtnEl = G.util.el('button', '', state.playing ? '⏸ 暂停气流' : '▶ 播放气流');
          playBtnEl.style.cssText = btnStyle(true);
          playBtnEl.onclick = function () { state.playing = !state.playing; playBtnEl.textContent = state.playing ? '⏸ 暂停气流' : '▶ 播放气流'; };
          var tip = G.util.el('span', '', '观察海洋暖湿气流翻越高山时的变化！');
          ctrl.appendChild(playBtnEl); ctrl.appendChild(tip);
        } else {
          DIST_RULES.forEach(function (r) {
            var b = G.util.el('button', '', r.label);
            b.style.cssText = btnStyle(state.distRule === r.id);
            b.onclick = function () { state.distRule = r.id; buildControls(); updateCaption(); };
            ctrl.appendChild(b);
          });
        }
      }

      function updateCaption() {
        if (step === 'form') {
          if (state.formT < 0.35) cap.textContent = '第1步 蒸发上升：太阳照射海洋和陆地水面，水变成看不见的水汽上升到高空。';
          else if (state.formT < 0.7) cap.textContent = '第2步 冷却成云：水汽越升越高，高空气温低，水汽遇冷凝结成无数小水滴和小冰晶，聚集成云！';
          else cap.textContent = '第3步 降雨/降雪：小水滴越聚越大，空气托不住了，就落回地面形成雨、雪、冰雹等降水！';
        } else if (step === 'chart') {
          var d = RAIN_TYPES[state.chartKey];
          var total = d.vals.reduce(function (a, b) { return a + b; }, 0);
          cap.textContent = d.name + '（年降水量约 ' + total + ' 毫米）：' + d.desc;
        } else if (step === 'types') {
          cap.textContent = '地形雨规律：暖湿气流沿山地迎风坡爬升，气温降低成云致雨（迎风坡多雨）；翻过山顶沿背风坡下沉，气温升高变干（背风坡少雨）！';
        } else {
          var r = DIST_RULES.filter(function (x) { return x.id === state.distRule; })[0];
          cap.textContent = r.desc;
        }
      }

      function setStep(s) {
        step = s;
        state.playing = (s === 'form' || s === 'types');
        STEPS.forEach(function (it) {
          var b = tabBtns[it.id];
          b.style.background = it.id === step ? '#2563eb' : '#e2e8f0';
          b.style.color = it.id === step ? '#fff' : '#334155';
        });
        buildControls();
        updateCaption();
      }

      function drawForm(ctx, w, h) {
        var t = state.formT;
        var sky = ctx.createLinearGradient(0, 0, 0, h * 0.78);
        sky.addColorStop(0, '#38bdf8'); sky.addColorStop(1, '#e0f2fe');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

        // Sun
        ctx.beginPath(); ctx.arc(w * 0.14, h * 0.18, 24, 0, Math.PI * 2);
        ctx.fillStyle = '#facc15'; ctx.fill();

        // Ocean & land
        var seaY = h * 0.78;
        ctx.fillStyle = '#0284c7'; ctx.fillRect(0, seaY, w * 0.62, h - seaY);
        ctx.fillStyle = '#4ade80'; ctx.fillRect(w * 0.62, seaY - 6, w * 0.38, h - seaY + 6);

        // Rising vapor arrows
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 5]);
        for (var i = 0; i < 4; i++) {
          var vx = w * (0.18 + i * 0.11);
          var vyTop = seaY - Math.min(1, t * 2.2) * h * 0.42;
          ctx.beginPath(); ctx.moveTo(vx, seaY - 6); ctx.lineTo(vx, vyTop); ctx.stroke();
        }
        ctx.setLineDash([]);
        pill(ctx, '⬆️ 1. 水汽蒸发上升', w * 0.28, h * 0.62, 'rgba(255,255,255,0.9)', '#0369a1', 13);

        // Cloud forming as t >= 0.3
        if (t >= 0.28) {
          var ca = Math.min(1, (t - 0.28) * 2.5);
          ctx.save();
          ctx.globalAlpha = ca;
          var cx = w * 0.52, cy = h * 0.28;
          var col = t > 0.68 ? '#64748b' : '#ffffff';
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(cx - 46, cy + 8, 28, 0, Math.PI * 2);
          ctx.arc(cx - 12, cy - 10, 36, 0, Math.PI * 2);
          ctx.arc(cx + 28, cy - 4, 32, 0, Math.PI * 2);
          ctx.arc(cx + 56, cy + 10, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          pill(ctx, '☁️ 2. 高空遇冷凝结成云', cx, cy - 42, '#ffffff', '#334155', 13);
        }

        // Rain falling as t >= 0.68
        if (t >= 0.68) {
          ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
          for (var r = 0; r < 14; r++) {
            var rx = w * 0.40 + (r % 7) * (w * 0.045);
            var ry = h * 0.38 + ((Math.floor(r / 7) * 45 + state.time * 95) % (seaY - h * 0.40));
            ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 12); ctx.stroke();
          }
          pill(ctx, '🌧️ 3. 水滴变大降落成雨', w * 0.74, h * 0.56, '#dbeafe', '#1d4ed8', 13);
        }
        pill(ctx, '降水的形成过程示意图', w * 0.5, 18, '#ffffff', '#1e3a8a', 13);
      }

      function drawChart(ctx, w, h) {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, w, h);
        var d = RAIN_TYPES[state.chartKey];
        var padL = 56, padR = 20, padT = 46, padB = 40;
        var gw = w - padL - padR, gh = h - padT - padB;
        var maxY = 300;

        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
        ctx.font = '13px ' + FONT; ctx.fillStyle = '#475569';
        for (var v = 0; v <= maxY; v += 50) {
          var yy = padT + gh - (v / maxY) * gh;
          ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + gw, yy); ctx.stroke();
          ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
          ctx.fillText(v + 'mm', padL - 6, yy);
        }

        var bw = (gw / 12) * 0.64;
        for (var i = 0; i < 12; i++) {
          var val = d.vals[i];
          var bh = (val / maxY) * gh;
          var x = padL + (i + 0.5) * (gw / 12) - bw / 2;
          var y = padT + gh - bh;
          rrect(ctx, x, y, bw, Math.max(2, bh), 4);
          ctx.fillStyle = '#38bdf8'; ctx.fill();
          ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 1.2; ctx.stroke();

          ctx.fillStyle = '#334155'; ctx.font = '13px ' + FONT; ctx.textAlign = 'center';
          ctx.fillText((i + 1) + '月', x + bw / 2, padT + gh + 14);
          if (val >= 20) {
            ctx.fillStyle = '#0369a1'; ctx.font = 'bold 12px ' + FONT;
            ctx.fillText(String(val), x + bw / 2, y - 8);
          }
        }
        pill(ctx, '降水量柱状图：' + d.name, w * 0.5, 20, '#ffffff', '#1e3a8a', 13);
      }

      function drawTypes(ctx, w, h) {
        var sky = ctx.createLinearGradient(0, 0, w, 0);
        sky.addColorStop(0, '#bae6fd'); sky.addColorStop(0.55, '#e0f2fe'); sky.addColorStop(1, '#fef3c7');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

        // Ocean on left
        var baseY = h * 0.80;
        ctx.fillStyle = '#0284c7'; ctx.fillRect(0, baseY, w * 0.22, h - baseY);
        ctx.fillStyle = '#22c55e'; ctx.fillRect(w * 0.22, baseY, w * 0.30, h - baseY);
        ctx.fillStyle = '#eab308'; ctx.fillRect(w * 0.52, baseY, w * 0.48, h - baseY);

        // Tall mountain
        var peakX = w * 0.52, peakY = h * 0.24;
        ctx.beginPath();
        ctx.moveTo(w * 0.22, baseY);
        ctx.lineTo(peakX, peakY);
        ctx.lineTo(w * 0.82, baseY);
        ctx.closePath();
        // Left green slope, right dry slope
        var mg = ctx.createLinearGradient(w * 0.22, 0, w * 0.82, 0);
        mg.addColorStop(0, '#4ade80'); mg.addColorStop(0.49, '#65a30d');
        mg.addColorStop(0.51, '#d6b478'); mg.addColorStop(1, '#e5c687');
        ctx.fillStyle = mg; ctx.fill();
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.stroke();

        // Animated airflow climbing windward and descending leeward
        var ph = state.time * 1.3;
        ctx.save();
        ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -ph * 36;
        ctx.beginPath();
        ctx.moveTo(w * 0.06, baseY - 24);
        ctx.lineTo(w * 0.22, baseY - 24);
        ctx.lineTo(peakX - 10, peakY - 12);
        ctx.stroke();
        ctx.strokeStyle = '#ea580c'; ctx.lineDashOffset = -ph * 36;
        ctx.beginPath();
        ctx.moveTo(peakX + 10, peakY - 12);
        ctx.lineTo(w * 0.84, baseY - 24);
        ctx.lineTo(w * 0.94, baseY - 24);
        ctx.stroke();
        ctx.restore();

        // Cloud & heavy rain on windward slope
        var cx = w * 0.36, cy = h * 0.34;
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(cx - 28, cy + 6, 20, 0, Math.PI * 2);
        ctx.arc(cx, cy - 6, 26, 0, Math.PI * 2);
        ctx.arc(cx + 28, cy + 4, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2.4;
        for (var i = 0; i < 10; i++) {
          var rx = cx - 32 + (i % 5) * 16;
          var ry = cy + 20 + ((Math.floor(i / 5) * 28 + state.time * 80) % (baseY - cy - 35));
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 10); ctx.stroke();
        }

        // Sun on dry leeward side
        ctx.beginPath(); ctx.arc(w * 0.82, h * 0.26, 20, 0, Math.PI * 2);
        ctx.fillStyle = '#facc15'; ctx.fill();

        pill(ctx, '🌊 海洋暖湿气流', w * 0.14, baseY + 18, '#dbeafe', '#1d4ed8', 13);
        pill(ctx, '🌧️ 迎风坡：上升冷却多雨', w * 0.28, h * 0.56, '#dcfce7', '#15803d', 13);
        pill(ctx, '☀️ 背风坡：下沉增温少雨', w * 0.74, h * 0.56, '#fef3c7', '#b45309', 13);
        pill(ctx, '地形雨形成示意图', w * 0.5, 18, '#ffffff', '#1e3a8a', 13);
      }

      function drawDistribution(ctx, w, h) {
        ctx.fillStyle = '#cfe8fc'; ctx.fillRect(0, 0, w, h);
        var fit = G.geo.fitFlat('world', { x: 8, y: 34, w: w - 16, h: h - 42 });
        G.geo.drawFlat(ctx, 'world', fit, { land: '#dce8cf', border: 'rgba(60,80,60,0.3)', borderWidth: 0.6 });

        // Draw equator & tropics
        function drawLat(lat, col, dash) {
          ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1.6;
          if (dash) ctx.setLineDash(dash);
          ctx.beginPath();
          for (var lo = -180; lo <= 180; lo += 6) {
            var p = fit.project(lo, lat);
            if (lo === -180) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
          }
          ctx.stroke(); ctx.restore();
        }
        drawLat(0, '#ef4444', null);
        drawLat(23.5, '#f59e0b', [5, 4]);
        drawLat(-23.5, '#f59e0b', [5, 4]);

        function blob(lon, lat, rx, ry, col, label, bg, fg) {
          var p = fit.project(lon, lat);
          ctx.save();
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.ellipse(p[0], p[1], rx, ry, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          if (label) pill(ctx, label, G.util.clamp(p[0], 74, w - 74), G.util.clamp(p[1], 50, h - 22), bg, fg, 13);
        }

        if (state.distRule === 'equator') {
          blob(-60, -2, 34, 18, 'rgba(14,165,233,0.55)', '赤道多雨', '#dbeafe', '#1d4ed8');
          blob(22, 0, 28, 16, 'rgba(14,165,233,0.55)', null);
          blob(115, 0, 36, 16, 'rgba(14,165,233,0.55)', '赤道多雨', '#dbeafe', '#1d4ed8');
          blob(20, 74, 48, 14, 'rgba(245,158,11,0.45)', '极地少雨', '#fef3c7', '#b45309');
        } else if (state.distRule === 'tropic') {
          blob(115, 25, 24, 16, 'rgba(14,165,233,0.58)', '东岸多雨', '#dbeafe', '#1d4ed8');
          blob(12, 23, 38, 18, 'rgba(234,179,8,0.62)', '西岸/内陆少雨(撒哈拉)', '#fef3c7', '#b45309');
          blob(135, -24, 24, 16, 'rgba(234,179,8,0.58)', '西岸少雨', '#fef3c7', '#b45309');
        } else if (state.distRule === 'midlat') {
          blob(5, 48, 22, 16, 'rgba(14,165,233,0.58)', '沿海多雨', '#dbeafe', '#1d4ed8');
          blob(75, 44, 34, 18, 'rgba(234,179,8,0.62)', '内陆少雨', '#fef3c7', '#b45309');
          blob(125, 38, 22, 16, 'rgba(14,165,233,0.58)', '沿海多雨', '#dbeafe', '#1d4ed8');
        } else {
          blob(91.7, 25.3, 18, 18, 'rgba(37,99,235,0.65)', '🌧️ 世界雨极：乞拉朋齐', '#dbeafe', '#1d4ed8');
          blob(-69, -23, 18, 18, 'rgba(234,88,12,0.65)', '☀️ 世界干极：阿塔卡马', '#ffedd5', '#c2410c');
        }
        pill(ctx, '世界年降水量分布规律图', w * 0.5, 18, '#ffffff', '#1e3a8a', 13);
      }

      function render() {
        var ctx = cv.ctx, w = cv.w, h = cv.h;
        ctx.clearRect(0, 0, w, h);
        if (step === 'form') drawForm(ctx, w, h);
        else if (step === 'chart') drawChart(ctx, w, h);
        else if (step === 'types') drawTypes(ctx, w, h);
        else drawDistribution(ctx, w, h);
      }

      function onResize() {
        var w = cvWrap.clientWidth || 600;
        var aspect = w < 500 ? 0.80 : 0.56;
        var h = Math.max(270, Math.min(w * aspect, 460));
        var d = window.devicePixelRatio || 1;
        cv.canvas.style.height = h + 'px';
        cv.canvas.width = Math.round(w * d);
        cv.canvas.height = Math.round(h * d);
        cv.ctx.setTransform(d, 0, 0, d, 0, 0);
        cv.w = w; cv.h = h;
        render();
      }
      window.addEventListener('resize', onResize);

      var raf = 0, lastT = 0;
      function loop(ts) {
        raf = requestAnimationFrame(loop);
        var dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0.016;
        lastT = ts;
        if (state.playing) {
          state.time += dt;
          if (step === 'form') {
            state.formT = (state.formT + dt * 0.18) % 1;
            if (sliderEl) sliderEl.value = Math.round(state.formT * 100);
            updateCaption();
          }
        }
        render();
      }

      setStep(step);
      onResize();
      raf = requestAnimationFrame(loop);

      return {
        destroy: function () {
          cancelAnimationFrame(raf);
          window.removeEventListener('resize', onResize);
        }
      };
    }
  });
})();
