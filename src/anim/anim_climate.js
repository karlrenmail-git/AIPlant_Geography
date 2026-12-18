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
    ctx.fillStyle = bg || 'rgba(255,255,255,0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = fg || '#1e293b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  var CLIMATES = [
    {
      id: 'af', name: '热带雨林气候', color: '#15803d', lon: -60, lat: -3, city: '新加坡/亚马孙',
      feature: '全年高温多雨',
      temp: [26, 26.5, 27, 27.5, 27.8, 27.5, 27, 27, 27, 27, 26.5, 26],
      rain: [240, 175, 190, 180, 170, 160, 155, 175, 170, 195, 250, 280],
      step1: '各月均温高（北半球/赤道附近）', step2: '最冷月 > 15℃ → 热带', step3: '全年各月多雨 → 热带雨林气候'
    },
    {
      id: 'bw', name: '热带沙漠气候', color: '#eab308', lon: 15, lat: 23, city: '开罗/撒哈拉',
      feature: '全年炎热干燥',
      temp: [15, 17, 20, 24, 28, 31, 32, 32, 29, 25, 20, 16],
      rain: [5, 4, 3, 2, 1, 0, 0, 0, 1, 2, 4, 5],
      step1: '7月最热 → 北半球', step2: '最冷月 ≈ 15℃ → 热带', step3: '全年少雨 → 热带沙漠气候'
    },
    {
      id: 'cs', name: '地中海气候', color: '#f97316', lon: 12, lat: 41, city: '罗马（地中海沿岸）',
      feature: '夏季炎热干燥，冬季温和多雨',
      temp: [8, 9, 11, 14, 18, 22, 25, 25, 22, 17, 12, 9],
      rain: [85, 75, 68, 60, 45, 22, 12, 20, 68, 110, 115, 98],
      step1: '7月最热 → 北半球', step2: '最冷月 0~15℃ → 亚热带', step3: '冬季多雨（雨热不同期）→ 地中海气候'
    },
    {
      id: 'cf', name: '温带海洋性气候', color: '#0ea5e9', lon: 0, lat: 51, city: '伦敦（欧洲西部）',
      feature: '全年温和湿润',
      temp: [4, 4.5, 6.5, 9, 12.5, 15.5, 17.5, 17, 14.5, 11, 7, 5],
      rain: [55, 42, 46, 45, 50, 48, 46, 52, 50, 65, 62, 58],
      step1: '7月最热 → 北半球', step2: '最冷月 > 0℃、夏凉 → 温带海洋', step3: '各月降水均匀 → 温带海洋性气候'
    },
    {
      id: 'dw', name: '温带季风气候', color: '#ec4899', lon: 116, lat: 40, city: '北京（亚洲东部）',
      feature: '夏季高温多雨，冬季寒冷干燥',
      temp: [-4, -1, 6, 14, 20, 25, 27, 25.5, 20, 13, 4.5, -2],
      rain: [3, 6, 9, 22, 35, 78, 185, 165, 50, 22, 8, 2],
      step1: '7月最热 → 北半球', step2: '最冷月 < 0℃ → 温带', step3: '夏季多雨（雨热同期）→ 温带季风气候'
    },
    {
      id: 'et', name: '寒带气候', color: '#6366f1', lon: 25, lat: 72, city: '北冰洋沿岸/南极',
      feature: '终年严寒，降水稀少',
      temp: [-22, -23, -20, -14, -6, 1, 4, 3, -2, -10, -16, -20],
      rain: [12, 10, 10, 12, 14, 22, 30, 28, 20, 16, 14, 12],
      step1: '7月略高 → 北半球', step2: '最热月 < 10℃ → 寒带', step3: '终年严寒少雨 → 寒带气候'
    },
    {
      id: 'h', name: '高原山地气候', color: '#8b5cf6', lon: 90, lat: 33, city: '青藏高原',
      feature: '高寒缺氧，垂直变化显著',
      temp: [-6, -4, 0, 4, 8, 12, 13, 12, 9, 4, -2, -5],
      rain: [2, 3, 5, 12, 28, 65, 105, 95, 52, 15, 4, 2],
      step1: '7月最热 → 北半球', step2: '海拔高导致全年气温偏低', step3: '高原山地气候'
    }
  ];

  function drawMiniClimograph(ctx, x, y, w, h, cl, highlightStep) {
    ctx.save();
    rrect(ctx, x, y, w, h, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.fill();
    ctx.strokeStyle = cl.color; ctx.lineWidth = 2; ctx.stroke();

    // Title
    ctx.fillStyle = cl.color;
    ctx.font = 'bold 14px ' + FONT;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(cl.name + '（' + cl.city + '）', x + 10, y + 8);
    ctx.fillStyle = '#475569';
    ctx.font = '13px ' + FONT;
    ctx.fillText('特点：' + cl.feature, x + 10, y + 27);

    var padL = 36, padR = 34, padT = 50, padB = 24;
    var gw = w - padL - padR, gh = h - padT - padB;
    var gx = x + padL, gy = y + padT;

    // Grid
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
    for (var i = 0; i <= 3; i++) {
      var yy = gy + (i / 3) * gh;
      ctx.beginPath(); ctx.moveTo(gx, yy); ctx.lineTo(gx + gw, yy); ctx.stroke();
    }

    // Rain bars (0..300mm)
    var bw = (gw / 12) * 0.6;
    for (var m = 0; m < 12; m++) {
      var bh = Math.min(1, cl.rain[m] / 300) * gh;
      var bx = gx + (m + 0.5) * (gw / 12) - bw / 2;
      ctx.fillStyle = highlightStep === 3 ? '#0284c7' : '#7dd3fc';
      ctx.fillRect(bx, gy + gh - bh, bw, bh);
      if (m % 2 === 0 || w > 280) {
        ctx.fillStyle = '#64748b'; ctx.font = '12px ' + FONT; ctx.textAlign = 'center';
        ctx.fillText(String(m + 1), bx + bw / 2, gy + gh + 12);
      }
    }

    // Temp curve (-25..35C)
    ctx.beginPath();
    for (var k = 0; k < 12; k++) {
      var tx = gx + (k + 0.5) * (gw / 12);
      var ty = gy + gh - ((cl.temp[k] + 25) / 60) * gh;
      if (k === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
    }
    ctx.strokeStyle = (highlightStep === 1 || highlightStep === 2) ? '#dc2626' : '#ef4444';
    ctx.lineWidth = (highlightStep === 1 || highlightStep === 2) ? 3.5 : 2.5;
    ctx.stroke();

    // 0C dashed reference line
    var y0 = gy + gh - (25 / 60) * gh;
    ctx.strokeStyle = 'rgba(239,68,68,0.45)'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(gx, y0); ctx.lineTo(gx + gw, y0); ctx.stroke();
    ctx.setLineDash([]);

    // Axis labels
    ctx.fillStyle = '#dc2626'; ctx.font = '12px ' + FONT; ctx.textAlign = 'right';
    ctx.fillText('35℃', gx - 4, gy + 4);
    ctx.fillText('0℃', gx - 4, y0 + 3);
    ctx.fillText('-25℃', gx - 4, gy + gh);
    ctx.fillStyle = '#0284c7'; ctx.textAlign = 'left';
    ctx.fillText('300', gx + gw + 3, gy + 4);
    ctx.fillText('0mm', gx + gw + 3, gy + gh);
    ctx.restore();
  }

  GEO.anims.register('climate', {
    title: '世界的气候',
    create: function (el, opts) {
      opts = opts || {};
      el.innerHTML = '';
      var root = G.util.el('div', 'an-climate-root');
      root.style.cssText = 'font-family:' + FONT + ';color:#1e293b;user-select:none;';
      el.appendChild(root);

      var STEPS = [
        { id: 'map', label: '🗺️ 世界气候分布' },
        { id: 'chart', label: '📈 气候资料图判读' },
        { id: 'factors', label: '🌍 影响气候的因素' }
      ];
      var step = STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'map';

      var tabBar = G.util.el('div', 'an-climate-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);
      var tabBtns = {};
      STEPS.forEach(function (s) {
        var b = G.util.el('button', 'an-climate-tab', s.label);
        b.style.cssText = 'border:none;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';';
        b.onclick = function () { setStep(s.id); };
        tabBar.appendChild(b);
        tabBtns[s.id] = b;
      });

      var cvWrap = G.util.el('div', 'an-climate-cv');
      cvWrap.style.cssText = 'border-radius:12px;overflow:hidden;background:#e8f4fd;border:1px solid #d5e6f5;';
      root.appendChild(cvWrap);
      var cv = G.util.canvas(cvWrap, 0.58, 460);

      var ctrl = G.util.el('div', 'an-climate-ctrl');
      ctrl.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px;padding:8px 12px;background:#f4f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrl);

      var cap = G.util.el('div', 'an-climate-cap');
      cap.style.cssText = 'margin-top:8px;padding:8px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.5;color:#334155;';
      root.appendChild(cap);

      var state = {
        selIdx: 0,
        readStep: 1, // 1=定球, 2=定带, 3=定型
        factorKey: 'lat' // 'lat' | 'sea' | 'topo'
      };
      var pinPts = [];

      function btnStyle(active, color) {
        return 'border:none;border-radius:8px;padding:6px 11px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';' +
          (active ? 'background:' + (color || '#2563eb') + ';color:#fff;' : 'background:#e2e8f0;color:#334155;');
      }

      function buildControls() {
        ctrl.innerHTML = '';
        if (step === 'map') {
          CLIMATES.forEach(function (c, i) {
            var b = G.util.el('button', '', c.name.replace('气候', ''));
            b.style.cssText = btnStyle(state.selIdx === i, c.color);
            b.onclick = function () { state.selIdx = i; buildControls(); updateCaption(); render(); };
            ctrl.appendChild(b);
          });
        } else if (step === 'chart') {
          var samples = [0, 2, 3, 4];
          samples.forEach(function (idx) {
            var c = CLIMATES[idx];
            var b = G.util.el('button', '', c.name.replace('气候', ''));
            b.style.cssText = btnStyle(state.selIdx === idx, c.color);
            b.onclick = function () { state.selIdx = idx; buildControls(); updateCaption(); render(); };
            ctrl.appendChild(b);
          });
          var sep = G.util.el('span', '', '| 判读步骤：');
          ctrl.appendChild(sep);
          [[1, '① 以温定球'], [2, '② 以温定带'], [3, '③ 以水定型']].forEach(function (st) {
            var b = G.util.el('button', '', st[1]);
            b.style.cssText = btnStyle(state.readStep === st[0], '#0f766e');
            b.onclick = function () { state.readStep = st[0]; buildControls(); updateCaption(); render(); };
            ctrl.appendChild(b);
          });
        } else {
          [['lat', '🌍 纬度位置'], ['sea', '🌊 海陆位置'], ['topo', '⛰️ 地形因素']].forEach(function (f) {
            var b = G.util.el('button', '', f[1]);
            b.style.cssText = btnStyle(state.factorKey === f[0]);
            b.onclick = function () { state.factorKey = f[0]; buildControls(); updateCaption(); render(); };
            ctrl.appendChild(b);
          });
        }
      }

      function updateCaption() {
        var cl = CLIMATES[state.selIdx];
        if (step === 'map') {
          cap.textContent = '【' + cl.name + '】代表地区：' + cl.city + '；气候特点：' + cl.feature + '！（点击地图上的圆点或下方按钮切换气候类型）';
        } else if (step === 'chart') {
          var sTxt = state.readStep === 1 ? cl.step1 : (state.readStep === 2 ? cl.step2 : cl.step3);
          cap.textContent = '三步判读法（' + cl.name + '）→ ' + sTxt;
        } else {
          if (state.factorKey === 'lat') cap.textContent = '纬度位置影响气候：赤道低纬全年高温多雨（热带雨林），极地高纬终年严寒（冰原苔原）。';
          else if (state.factorKey === 'sea') cap.textContent = '海陆位置影响气候：中纬度沿海受海洋调节，降水多、温差小；内陆距海远，降水少、温差大！';
          else cap.textContent = '地形因素影响气候：海拔高气温低（“一山有四季”），山地迎风坡多雨、背风坡少雨！';
        }
      }

      function setStep(s) {
        step = s;
        if (step === 'chart' && [0, 2, 3, 4].indexOf(state.selIdx) < 0) state.selIdx = 2;
        STEPS.forEach(function (it) {
          var b = tabBtns[it.id];
          b.style.background = it.id === step ? '#2563eb' : '#e2e8f0';
          b.style.color = it.id === step ? '#fff' : '#334155';
        });
        buildControls();
        updateCaption();
        render();
      }

      function onPointerDown(e) {
        if (step !== 'map') return;
        var rect = cv.canvas.getBoundingClientRect();
        var x = e.clientX - rect.left, y = e.clientY - rect.top;
        for (var i = 0; i < pinPts.length; i++) {
          if (Math.hypot(pinPts[i][0] - x, pinPts[i][1] - y) < 22) {
            state.selIdx = i;
            buildControls();
            updateCaption();
            render();
            break;
          }
        }
      }
      cv.canvas.addEventListener('pointerdown', onPointerDown);

      function drawMap(ctx, w, h) {
        ctx.fillStyle = '#cfe8fc'; ctx.fillRect(0, 0, w, h);
        var narrow = w < 520;
        var mapBox = narrow
          ? { x: 6, y: 30, w: w - 12, h: h * 0.48 }
          : { x: 6, y: 32, w: w * 0.62, h: h - 40 };
        var fit = G.geo.fitFlat('world', mapBox);
        G.geo.drawFlat(ctx, 'world', fit, { land: '#d7e6c9', border: 'rgba(60,80,60,0.32)', borderWidth: 0.6 });

        pinPts = [];
        CLIMATES.forEach(function (c, i) {
          var p = fit.project(c.lon, c.lat);
          pinPts.push(p);
          var sel = i === state.selIdx;
          ctx.beginPath(); ctx.arc(p[0], p[1], sel ? 11 : 7.5, 0, Math.PI * 2);
          ctx.fillStyle = c.color; ctx.fill();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = sel ? 3 : 2; ctx.stroke();
        });

        var cl = CLIMATES[state.selIdx];
        if (narrow) {
          drawMiniClimograph(ctx, 10, h * 0.50 + 18, w - 20, h * 0.48 - 24, cl, 0);
        } else {
          drawMiniClimograph(ctx, w * 0.63 + 6, 36, w * 0.35 - 10, h - 46, cl, 0);
        }
        pill(ctx, '世界主要气候类型分布（点击彩色圆点）', w * 0.5, 16, '#ffffff', '#1e3a8a', 13);
      }

      function drawChartStep(ctx, w, h) {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, w, h);
        var cl = CLIMATES[state.selIdx];
        var narrow = w < 520;
        if (narrow) {
          drawMiniClimograph(ctx, 12, 34, w - 24, h * 0.62, cl, state.readStep);
          var boxY = 34 + h * 0.62 + 8;
          rrect(ctx, 12, boxY, w - 24, h - boxY - 8, 10);
          ctx.fillStyle = '#f0fdf4'; ctx.fill();
          ctx.strokeStyle = '#86efac'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = '#166534'; ctx.font = 'bold 14px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          var st = state.readStep === 1 ? '① 以温定球：' + cl.step1 : (state.readStep === 2 ? '② 以温定带：' + cl.step2 : '③ 以水定型：' + cl.step3);
          ctx.fillText(st, 22, boxY + (h - boxY - 8) / 2);
        } else {
          drawMiniClimograph(ctx, 16, 40, w * 0.56, h - 54, cl, state.readStep);
          var rx = w * 0.56 + 28, rw = w - rx - 16;
          var stepsInfo = [
            { n: 1, title: '① 以温定球', body: cl.step1 },
            { n: 2, title: '② 以温定带', body: cl.step2 },
            { n: 3, title: '③ 以水定型', body: cl.step3 }
          ];
          var sh = (h - 74) / 3;
          stepsInfo.forEach(function (it, idx) {
            var sy = 40 + idx * (sh + 10);
            var active = state.readStep === it.n;
            rrect(ctx, rx, sy, rw, sh, 10);
            ctx.fillStyle = active ? '#dcfce7' : '#ffffff'; ctx.fill();
            ctx.strokeStyle = active ? '#16a34a' : '#cbd5e1'; ctx.lineWidth = active ? 2.5 : 1.2; ctx.stroke();
            ctx.fillStyle = active ? '#15803d' : '#334155';
            ctx.font = 'bold 14px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
            ctx.fillText(it.title, rx + 12, sy + 12);
            ctx.fillStyle = '#475569'; ctx.font = '13px ' + FONT;
            ctx.fillText(it.body, rx + 12, sy + 36);
          });
        }
        pill(ctx, '气候资料图“三步判读法”演示', w * 0.5, 18, '#ffffff', '#1e3a8a', 13);
      }

      function drawFactors(ctx, w, h) {
        ctx.fillStyle = '#f0f9ff'; ctx.fillRect(0, 0, w, h);
        var half = w * 0.5;
        if (state.factorKey === 'lat') {
          // Left: Tropical rainforest; Right: Polar ice
          rrect(ctx, 14, 42, half - 22, h - 56, 14);
          ctx.fillStyle = '#dcfce7'; ctx.fill();
          ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 2; ctx.stroke();
          rrect(ctx, half + 8, 42, half - 22, h - 56, 14);
          ctx.fillStyle = '#e0f2fe'; ctx.fill();
          ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2; ctx.stroke();

          ctx.font = '46px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('🌴☀️🌧️', half * 0.5, h * 0.42);
          ctx.fillText('🧊❄️🐧', half * 1.5, h * 0.42);
          pill(ctx, '低纬度（赤道）：全年高温多雨', half * 0.5, h * 0.68, '#ffffff', '#15803d', 13);
          pill(ctx, '高纬度（极地）：终年严寒少雨', half * 1.5, h * 0.68, '#ffffff', '#0369a1', 13);
          pill(ctx, '因素一：纬度位置（决定热量带）', w * 0.5, 20, '#ffffff', '#1e3a8a', 13);
        } else if (state.factorKey === 'sea') {
          rrect(ctx, 14, 42, half - 22, h - 56, 14);
          ctx.fillStyle = '#dbeafe'; ctx.fill();
          ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2; ctx.stroke();
          rrect(ctx, half + 8, 42, half - 22, h - 56, 14);
          ctx.fillStyle = '#fef3c7'; ctx.fill();
          ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2; ctx.stroke();

          ctx.font = '46px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('🌊🌧️🌳', half * 0.5, h * 0.42);
          ctx.fillText('🏜️☀️🐪', half * 1.5, h * 0.42);
          pill(ctx, '沿海地区：降水多、温差小', half * 0.5, h * 0.68, '#ffffff', '#1d4ed8', 13);
          pill(ctx, '内陆地区：降水少、温差大', half * 1.5, h * 0.68, '#ffffff', '#b45309', 13);
          pill(ctx, '因素二：海陆位置（影响降水和温差）', w * 0.5, 20, '#ffffff', '#1e3a8a', 13);
        } else {
          // Mountain vertical zones + rain shadow
          var baseY = h * 0.84, peakY = h * 0.22;
          ctx.beginPath();
          ctx.moveTo(w * 0.1, baseY); ctx.lineTo(w * 0.5, peakY); ctx.lineTo(w * 0.9, baseY); ctx.closePath();
          var mg = ctx.createLinearGradient(0, peakY, 0, baseY);
          mg.addColorStop(0, '#ffffff'); mg.addColorStop(0.25, '#94a3b8'); mg.addColorStop(0.55, '#86efac'); mg.addColorStop(1, '#22c55e');
          ctx.fillStyle = mg; ctx.fill();
          ctx.strokeStyle = '#475569'; ctx.lineWidth = 2; ctx.stroke();

          pill(ctx, '❄️ 山顶：终年积雪', w * 0.5, peakY + 24, '#e0f2fe', '#0369a1', 13);
          pill(ctx, '🌧️ 迎风坡多雨', w * 0.24, h * 0.56, '#dcfce7', '#15803d', 13);
          pill(ctx, '☀️ 背风坡少雨', w * 0.76, h * 0.56, '#fef3c7', '#b45309', 13);
          pill(ctx, '🌳 山脚：温暖茂密', w * 0.5, baseY - 18, '#dcfce7', '#166534', 13);
          pill(ctx, '因素三：地形（海拔影响气温，坡向影响降水）', w * 0.5, 20, '#ffffff', '#1e3a8a', 13);
        }
      }

      function render() {
        var ctx = cv.ctx, w = cv.w, h = cv.h;
        ctx.clearRect(0, 0, w, h);
        if (step === 'map') drawMap(ctx, w, h);
        else if (step === 'chart') drawChartStep(ctx, w, h);
        else drawFactors(ctx, w, h);
      }

      function onResize() {
        var w = cvWrap.clientWidth || 600;
        var aspect = w < 500 ? 1.05 : 0.58;
        var h = Math.max(320, Math.min(w * aspect, 470));
        var d = window.devicePixelRatio || 1;
        cv.canvas.style.height = h + 'px';
        cv.canvas.width = Math.round(w * d);
        cv.canvas.height = Math.round(h * d);
        cv.ctx.setTransform(d, 0, 0, d, 0, 0);
        cv.w = w; cv.h = h;
        render();
      }
      window.addEventListener('resize', onResize);

      setStep(step);
      onResize();

      return {
        destroy: function () {
          window.removeEventListener('resize', onResize);
          cv.canvas.removeEventListener('pointerdown', onPointerDown);
        }
      };
    }
  });
})();
