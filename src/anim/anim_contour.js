(function () {
  var G = window.GEO;
  if (!G || !G.anims) return;

  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';
  var STEPS = [
    { id: 'build', label: '立体切片→等高线' },
    { id: 'parts', label: '五种地形部位' },
    { id: 'slope', label: '疏密与坡度' },
    { id: 'layer', label: '分层设色图' },
    { id: 'profile', label: '地形剖面图' }
  ];

  function injectStyle() {
    if (document.getElementById('style-an-cnt')) return;
    var s = document.createElement('style');
    s.id = 'style-an-cnt';
    s.textContent =
      '.an-cnt-root{font-family:' + FONT + ';color:#1e293b;user-select:none;-webkit-user-select:none}' +
      '.an-cnt-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}' +
      '.an-cnt-tab{border:none;border-radius:999px;padding:6px 13px;font-size:13px;font-weight:600;cursor:pointer;background:#ecfdf5;color:#047857;transition:all .15s;font-family:inherit}' +
      '.an-cnt-tab:hover{background:#d1fae5}' +
      '.an-cnt-tab.active{background:linear-gradient(135deg,#059669,#10b981);color:#fff;box-shadow:0 2px 8px rgba(5,150,105,.3)}' +
      '.an-cnt-stage{position:relative;border-radius:14px;overflow:hidden;background:#f8fafc;border:1px solid #cbd5e1}' +
      '.an-cnt-cap{margin-top:8px;padding:8px 12px;border-radius:10px;background:#ecfdf5;border:1px solid #a7f3d0;font-size:14px;line-height:1.45;color:#064e3b}' +
      '.an-cnt-ctrl{margin-top:8px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0}' +
      '.an-cnt-btn{border:1px solid #cbd5e1;border-radius:8px;padding:6px 11px;font-size:13px;font-weight:600;cursor:pointer;background:#fff;color:#1e293b;font-family:inherit;transition:all .15s}' +
      '.an-cnt-btn:hover{background:#f1f5f9}' +
      '.an-cnt-btn.primary{background:#059669;color:#fff;border-color:#059669}' +
      '.an-cnt-btn.active{background:#f59e0b;color:#fff;border-color:#d97706}' +
      '.an-cnt-slider-wrap{display:flex;align-items:center;gap:8px;flex:1;min-width:165px}' +
      '.an-cnt-slider{flex:1;accent-color:#059669;cursor:pointer;height:6px}' +
      '.an-cnt-val{font-size:13px;font-weight:700;color:#047857;min-width:64px;text-align:right;white-space:nowrap}';
    document.head.appendChild(s);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---- Heightfields (x, y in [-1, 1]) ----
  // 1. Parts / Profile terrain: 2 distinct peaks (~535m & ~460m), clear saddle dip (~270m), SW ridge, S valley, NE cliff
  function hParts(x, y) {
    // West peak (-0.42, -0.06)
    var d1 = (x + 0.42) * (x + 0.42) * 7.5 + (y + 0.06) * (y + 0.06) * 7.5;
    var p1 = 345 * Math.exp(-d1);
    // East peak (0.38, -0.06)
    var d2 = (x - 0.38) * (x - 0.38) * 8.2 + (y + 0.06) * (y + 0.06) * 8.2;
    var p2 = 275 * Math.exp(-d2);
    // Connecting saddle ridge between the two peaks
    var sad = 115 * Math.exp(-(x * x * 2.4 + (y + 0.06) * (y + 0.06) * 9.0));
    // Ridge extending SW from West peak (contours bulge toward lower elevation)
    var rx = x + 0.42, ry = y + 0.06;
    var uR = (-rx * 0.62 + ry * 0.78);
    var vR = (rx * 0.78 + ry * 0.62);
    var ridge = uR > 0 ? 155 * Math.exp(-vR * vR * 24) * Math.exp(-uR * uR * 2.2) : 0;
    // Valley carving South from saddle (contours bulge toward higher elevation)
    var vx = x - 0.02, vy = y - 0.38;
    var valley = -125 * Math.exp(-(vx * vx * 20 + vy * vy * 3.0));
    // Gentle broad base
    var base = 95 * Math.exp(-(x * x * 0.85 + y * y * 0.85));
    var h = base + p1 + p2 + sad + ridge + valley;
    // Smooth steep cliff on NE flank of East peak
    var cx = x - 0.46, cy = y + 0.34;
    var along = cx * 0.55 - cy * 0.83;
    var across = cx * 0.83 + cy * 0.55;
    var cliffMask = Math.exp(-across * across * 16);
    var drop = 1 / (1 + Math.exp(-along * 22));
    h -= drop * 175 * cliffMask;
    return Math.max(20, Math.min(565, h));
  }

  // 2. Layered hypsometric terrain (-180m ocean to 1120m snow peak)
  function hLayer(x, y) {
    var dMain = (x + 0.18) * (x + 0.18) * 4.2 + (y + 0.10) * (y + 0.10) * 4.2;
    var dSub = (x - 0.36) * (x - 0.36) * 5.2 + (y - 0.18) * (y - 0.18) * 5.2;
    var dPlain = (x + 0.42) * (x + 0.42) * 2.0 + (y - 0.35) * (y - 0.35) * 2.0;
    var h = -190 + 1310 * Math.exp(-dMain) + 560 * Math.exp(-dSub) + 310 * Math.exp(-dPlain);
    var dSea = (x - 0.65) * (x - 0.65) + (y - 0.65) * (y - 0.65);
    h -= 160 * Math.exp(-dSea * 2.5);
    return Math.max(-220, Math.min(1140, h));
  }

  // Marching squares segment extractor -> returns array of [x1,y1,x2,y2] in [-1,1]
  function extractContours(fn, level, N) {
    N = N || 44;
    var grid = [];
    var i, j;
    for (j = 0; j <= N; j++) {
      var row = [];
      var y = -1 + (2 * j) / N;
      for (i = 0; i <= N; i++) {
        var x = -1 + (2 * i) / N;
        row.push(fn(x, y));
      }
      grid.push(row);
    }
    var segs = [];
    function interp(v1, v2) {
      var d = v2 - v1;
      return Math.abs(d) < 1e-6 ? 0.5 : (level - v1) / d;
    }
    for (j = 0; j < N; j++) {
      var y0 = -1 + (2 * j) / N, y1 = -1 + (2 * (j + 1)) / N;
      for (i = 0; i < N; i++) {
        var x0 = -1 + (2 * i) / N, x1 = -1 + (2 * (i + 1)) / N;
        var a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i + 1], d = grid[j + 1][i];
        var pts = [];
        if ((a >= level) !== (b >= level)) pts.push([x0 + interp(a, b) * (x1 - x0), y0]);
        if ((b >= level) !== (c >= level)) pts.push([x1, y0 + interp(b, c) * (y1 - y0)]);
        if ((c >= level) !== (d >= level)) pts.push([x0 + interp(d, c) * (x1 - x0), y1]);
        if ((d >= level) !== (a >= level)) pts.push([x0, y0 + interp(a, d) * (y1 - y0)]);
        if (pts.length === 2) {
          segs.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
        } else if (pts.length === 4) {
          segs.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
          segs.push([pts[2][0], pts[2][1], pts[3][0], pts[3][1]]);
        }
      }
    }
    return segs;
  }

  // Precompute parts contour levels
  var PARTS_LEVELS = [100, 200, 300, 400, 500];
  var PARTS_CONTOURS = {};
  PARTS_LEVELS.forEach(function (lv) { PARTS_CONTOURS[lv] = extractContours(hParts, lv, 46); });

  var LAYER_LEVELS = [-100, 0, 200, 500, 800, 1000];
  var LAYER_CONTOURS = {};
  LAYER_LEVELS.forEach(function (lv) { LAYER_CONTOURS[lv] = extractContours(hLayer, lv, 40); });

  var PART_INFO = [
    { id: 'peak', name: '山顶（山峰）', x: -0.42, y: -0.06, rule: '闭合曲线，中间高、四周低', tip: '口诀：中心数值最大，常标 ▲ 和海拔数字', color: '#dc2626' },
    { id: 'ridge', name: '山脊', x: -0.66, y: 0.34, rule: '等高线弯曲部分向海拔低处凸出', tip: '口诀：凸低为脊（中间高、两侧低，是分水线）', color: '#ea580c' },
    { id: 'valley', name: '山谷', x: 0.02, y: 0.38, rule: '等高线弯曲部分向海拔高处凸出', tip: '口诀：凸高为谷（中间低、两侧高，容易发育河流）', color: '#0284c7' },
    { id: 'saddle', name: '鞍部', x: -0.02, y: -0.06, rule: '两座山顶之间的相对低洼部位', tip: '口诀：形似马鞍，左右是山顶、前后是山谷', color: '#7c3aed' },
    { id: 'cliff', name: '陡崖', x: 0.46, y: -0.34, rule: '多条等高线重合在一起', tip: '口诀：等高线重叠处即为悬崖峭壁，适合攀岩/瀑布', color: '#b91c1c' }
  ];

  function layerColor(h) {
    if (h < -80) return '#1d4ed8';
    if (h < 0) return '#60a5fa';
    if (h < 200) return '#4ade80';
    if (h < 500) return '#fde047';
    if (h < 800) return '#fb923c';
    if (h < 1000) return '#b45309';
    return '#f8fafc';
  }

  function layerMeaning(h) {
    if (h < 0) return '海洋（蓝色，越深颜色越暗）';
    if (h < 200) return '平原（绿色，海拔 < 200 米）';
    if (h < 500) return '丘陵/低山（黄色，200 ~ 500 米）';
    if (h < 1000) return '高山/高原（褐橙色，500 ~ 1000 米）';
    return '雪山/极高山（白色，> 1000 米）';
  }

  G.anims.register('contour', {
    title: '等高线地形图',
    create: function (el, opts) {
      opts = opts || {};
      injectStyle();
      el.innerHTML = '';

      var root = G.util.el('div', 'an-cnt-root');
      var tabsEl = G.util.el('div', 'an-cnt-tabs');
      var stageEl = G.util.el('div', 'an-cnt-stage');
      var capEl = G.util.el('div', 'an-cnt-cap');
      var ctrlEl = G.util.el('div', 'an-cnt-ctrl');
      root.appendChild(tabsEl);
      root.appendChild(stageEl);
      root.appendChild(capEl);
      root.appendChild(ctrlEl);
      el.appendChild(root);

      var canvas = document.createElement('canvas');
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.touchAction = 'none';
      stageEl.appendChild(canvas);
      var ctx = canvas.getContext('2d');
      var W = 600, H = 380;

      // Offscreen raster for layer step (smooth fast hypsometric tinting)
      var layerImg = document.createElement('canvas');
      layerImg.width = 110;
      layerImg.height = 110;
      var lctx = layerImg.getContext('2d');
      for (var ly = 0; ly < 110; ly++) {
        for (var lx = 0; lx < 110; lx++) {
          var hx = -1 + (2 * lx) / 109;
          var hy = -1 + (2 * ly) / 109;
          lctx.fillStyle = layerColor(hLayer(hx, hy));
          lctx.fillRect(lx, ly, 1, 1);
        }
      }

      function resize() {
        var w = stageEl.clientWidth || 600;
        var h = w < 540 ? Math.min(Math.round(w * 1.15), 500) : Math.min(Math.round(w * 0.60), 470);
        var dpr = window.devicePixelRatio || 1;
        canvas.style.height = h + 'px';
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        W = w; H = h;
      }
      resize();

      var state = {
        step: (opts.step && STEPS.some(function (s) { return s.id === opts.step; })) ? opts.step : 'build',
        cutH: 360, // for build step (0..550)
        buildPlaying: true,
        partSel: 'ridge',
        climbPlaying: true,
        climbT: 0.45, // 0..1 hiker progress
        peakShift: -0.35, // asymmetric mountain peak position (-0.55..-0.15)
        layerAlpha: 1, // 0..1 color overlay
        probe: { x: -0.16, y: -0.08 },
        profA: { x: -0.78, y: -0.05 },
        profB: { x: 0.78, y: -0.05 },
        dragging: null,
        t: 0,
        hits: [],
        profBox: null,
        layerBox: null
      };

      var tabBtns = {};
      STEPS.forEach(function (st) {
        var b = G.util.el('button', 'an-cnt-tab', st.label);
        b.onclick = function () { setStep(st.id); };
        tabsEl.appendChild(b);
        tabBtns[st.id] = b;
      });

      function updateCaption() {
        if (state.step === 'build') {
          capEl.textContent = '⛰️ 用水平面每隔 100 米横切山体，把切口线垂直投影到下方平面，就得到了等高线地形图！拖动滑块改变切割高度。';
        } else if (state.step === 'parts') {
          var p = PART_INFO.filter(function (x) { return x.id === state.partSel; })[0] || PART_INFO[0];
          capEl.textContent = '🧭 【' + p.name + '】' + p.rule + '。' + p.tip + '！';
        } else if (state.step === 'slope') {
          capEl.textContent = '🥾 同一座山，左侧坡度陡，下方等高线密集；右侧坡度缓，下方等高线稀疏。口诀：等高线密集坡陡，稀疏坡缓！';
        } else if (state.step === 'layer') {
          var ph = Math.round(hLayer(state.probe.x, state.probe.y));
          capEl.textContent = '🎨 分层设色地形图在不同等高线之间涂上不同颜色。当前探测点海拔约 ' + ph + ' 米 → ' + layerMeaning(ph) + '（点击地图任意处探测）。';
        } else {
          capEl.textContent = '📈 拖动等高线图上的红色端点 A 和 B，下方实时切出对应的地形剖面图，山顶、鞍部、山谷的高低起伏一目了然！';
        }
      }

      var buildSlider, buildVal, buildPlayBtn, climbBtn, layerSlider, layerVal;

      function buildControls() {
        ctrlEl.innerHTML = '';
        if (state.step === 'build') {
          buildPlayBtn = G.util.el('button', 'an-cnt-btn primary', state.buildPlaying ? '⏸ 暂停切片' : '▶ 自动切片');
          buildPlayBtn.onclick = function () {
            state.buildPlaying = !state.buildPlaying;
            buildPlayBtn.textContent = state.buildPlaying ? '⏸ 暂停切片' : '▶ 自动切片';
          };
          ctrlEl.appendChild(buildPlayBtn);

          var sw = G.util.el('div', 'an-cnt-slider-wrap');
          var lb = G.util.el('span', '', '切割高度');
          lb.style.fontSize = '13px'; lb.style.fontWeight = '600'; lb.style.color = '#475569';
          buildSlider = document.createElement('input');
          buildSlider.type = 'range'; buildSlider.min = '50'; buildSlider.max = '540';
          buildSlider.value = String(Math.round(state.cutH));
          buildSlider.className = 'an-cnt-slider';
          buildSlider.oninput = function () {
            state.cutH = Number(buildSlider.value);
            state.buildPlaying = false;
            buildPlayBtn.textContent = '▶ 自动切片';
            buildVal.textContent = Math.round(state.cutH) + ' 米';
          };
          buildVal = G.util.el('span', 'an-cnt-val', Math.round(state.cutH) + ' 米');
          sw.appendChild(lb); sw.appendChild(buildSlider); sw.appendChild(buildVal);
          ctrlEl.appendChild(sw);
        } else if (state.step === 'parts') {
          PART_INFO.forEach(function (p) {
            var b = G.util.el('button', 'an-cnt-btn' + (state.partSel === p.id ? ' active' : ''), p.name.replace('（山峰）', ''));
            b.onclick = function () {
              state.partSel = p.id;
              buildControls();
              updateCaption();
            };
            ctrlEl.appendChild(b);
          });
        } else if (state.step === 'slope') {
          climbBtn = G.util.el('button', 'an-cnt-btn primary', state.climbPlaying ? '⏸ 暂停爬坡' : '▶ 开始爬坡');
          climbBtn.onclick = function () {
            state.climbPlaying = !state.climbPlaying;
            climbBtn.textContent = state.climbPlaying ? '⏸ 暂停爬坡' : '▶ 开始爬坡';
          };
          ctrlEl.appendChild(climbBtn);
          var rst = G.util.el('button', 'an-cnt-btn', '↺ 重新出发');
          rst.onclick = function () { state.climbT = 0; state.climbPlaying = true; climbBtn.textContent = '⏸ 暂停爬坡'; };
          ctrlEl.appendChild(rst);

          var sws = G.util.el('div', 'an-cnt-slider-wrap');
          var lbs = G.util.el('span', '', '调整坡度差');
          lbs.style.fontSize = '13px'; lbs.style.fontWeight = '600'; lbs.style.color = '#475569';
          var sl = document.createElement('input');
          sl.type = 'range'; sl.min = '-55'; sl.max = '-12';
          sl.value = String(Math.round(state.peakShift * 100));
          sl.className = 'an-cnt-slider';
          sl.oninput = function () { state.peakShift = Number(sl.value) / 100; };
          sws.appendChild(lbs); sws.appendChild(sl);
          ctrlEl.appendChild(sws);
        } else if (state.step === 'layer') {
          [
            { label: '纯等高线图', v: 0 },
            { label: '半透明叠加', v: 0.5 },
            { label: '分层设色图', v: 1 }
          ].forEach(function (o) {
            var b = G.util.el('button', 'an-cnt-btn' + (Math.abs(state.layerAlpha - o.v) < 0.08 ? ' active' : ''), o.label);
            b.onclick = function () {
              state.layerAlpha = o.v;
              if (layerSlider) layerSlider.value = String(Math.round(o.v * 100));
              if (layerVal) layerVal.textContent = Math.round(o.v * 100) + '%';
              buildControls();
            };
            ctrlEl.appendChild(b);
          });
          var swl = G.util.el('div', 'an-cnt-slider-wrap');
          var lbl = G.util.el('span', '', '着色透明度');
          lbl.style.fontSize = '13px'; lbl.style.fontWeight = '600'; lbl.style.color = '#475569';
          layerSlider = document.createElement('input');
          layerSlider.type = 'range'; layerSlider.min = '0'; layerSlider.max = '100';
          layerSlider.value = String(Math.round(state.layerAlpha * 100));
          layerSlider.className = 'an-cnt-slider';
          layerSlider.oninput = function () {
            state.layerAlpha = Number(layerSlider.value) / 100;
            layerVal.textContent = Math.round(state.layerAlpha * 100) + '%';
          };
          layerVal = G.util.el('span', 'an-cnt-val', Math.round(state.layerAlpha * 100) + '%');
          swl.appendChild(lbl); swl.appendChild(layerSlider); swl.appendChild(layerVal);
          ctrlEl.appendChild(swl);
        } else {
          [
            { label: '双峰与鞍部', a: { x: -0.78, y: -0.06 }, b: { x: 0.78, y: -0.06 } },
            { label: '穿越山脊与山谷', a: { x: -0.82, y: 0.36 }, b: { x: 0.58, y: 0.34 } },
            { label: '穿越陡崖', a: { x: 0.12, y: -0.82 }, b: { x: 0.72, y: -0.04 } }
          ].forEach(function (pr) {
            var b = G.util.el('button', 'an-cnt-btn', pr.label);
            b.onclick = function () {
              state.profA = { x: pr.a.x, y: pr.a.y };
              state.profB = { x: pr.b.x, y: pr.b.y };
            };
            ctrlEl.appendChild(b);
          });
        }
      }

      function setStep(stepId) {
        state.step = stepId;
        STEPS.forEach(function (st) {
          tabBtns[st.id].className = 'an-cnt-tab' + (st.id === stepId ? ' active' : '');
        });
        buildControls();
        updateCaption();
      }

      // ---- STEP 1: BUILD (3D mountain slice -> 2D contour projection) ----
      function renderBuild() {
        // Soft sky-to-paper background
        var bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#e0f2fe');
        bg.addColorStop(0.55, '#f0fdf4');
        bg.addColorStop(1, '#f8fafc');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        var cx = W * 0.5;
        var base3DY = H * 0.48;
        var mapCY = H * 0.78;
        var rxMax = Math.min(W * 0.34, 240);
        var ry3D = Math.min(H * 0.085, 36);
        var ryMap = Math.min(H * 0.14, 62);
        var peakHpx = H * 0.36;

        // Bottom 2D paper plane (tilted parallelogram/rounded rect)
        roundRect(ctx, cx - rxMax - 36, mapCY - ryMap - 16, (rxMax + 36) * 2, (ryMap + 16) * 2, 14);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = '#64748b';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'left';
        ctx.fillText('平面等高线图（等高距 100米）', cx - rxMax - 22, mapCY - ryMap + 4);

        // Mountain shape: radius(h) slightly asymmetric (steeper left, gentler right)
        function sliceParams(h) {
          var f = G.util.clamp(1 - h / 550, 0.04, 1);
          var r = rxMax * Math.pow(f, 0.88);
          var offX = -rxMax * 0.12 * (1 - f); // peak shifts slightly left
          return { x: cx + offX, r: r };
        }

        // Draw 3D mountain body as smooth stacked horizontal ribbons from h=0 to h=540
        for (var h = 0; h <= 540; h += 6) {
          var sp = sliceParams(h);
          var y = base3DY - (h / 550) * peakHpx;
          var ry = ry3D * (sp.r / rxMax);
          var t = h / 550;
          var col = t < 0.35 ? '#4ade80' : (t < 0.65 ? '#a3e635' : (t < 0.85 ? '#d9a760' : '#a16207'));
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(sp.x, y, sp.r, Math.max(2, ry), 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw elevation slices (100, 200, 300, 400, 500m)
        var levels = [100, 200, 300, 400, 500];
        var cols = ['#16a34a', '#65a30d', '#ca8a04', '#ea580c', '#dc2626'];
        levels.forEach(function (lv, idx) {
          var active = state.cutH >= lv;
          var sp = sliceParams(lv);
          var y3d = base3DY - (lv / 550) * peakHpx;
          var ry3 = ry3D * (sp.r / rxMax);
          var ry2 = ryMap * (sp.r / rxMax);

          if (active) {
            // Dashed vertical projection lines from 3D slice edges to 2D map
            ctx.save();
            ctx.strokeStyle = 'rgba(234,88,12,0.32)';
            ctx.setLineDash([4, 4]);
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(sp.x - sp.r, y3d); ctx.lineTo(sp.x - sp.r, mapCY);
            ctx.moveTo(sp.x + sp.r, y3d); ctx.lineTo(sp.x + sp.r, mapCY);
            ctx.stroke();
            ctx.restore();

            // 3D ring on mountain
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.ellipse(sp.x, y3d, sp.r, Math.max(3, ry3), 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = cols[idx];
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // 2D projected contour ring on flat plane
            ctx.strokeStyle = cols[idx];
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(sp.x, mapCY, sp.r, Math.max(4, ry2), 0, 0, Math.PI * 2);
            ctx.stroke();

            // Elevation label on 2D ring
            ctx.fillStyle = cols[idx];
            ctx.font = 'bold 12px ' + FONT;
            ctx.textAlign = 'center';
            ctx.fillText(lv + 'm', sp.x + sp.r * 0.72, mapCY + ry2 * 0.65 + 4);
          } else {
            // Faint preview on mountain
            ctx.strokeStyle = 'rgba(255,255,255,0.35)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(sp.x, y3d, sp.r, Math.max(3, ry3), 0, 0, Math.PI);
            ctx.stroke();
          }
        });

        // Glowing cutting plane at state.cutH
        var cutY = base3DY - (state.cutH / 550) * peakHpx;
        ctx.save();
        roundRect(ctx, cx - rxMax - 24, cutY - 14, (rxMax + 24) * 2, 28, 6);
        ctx.fillStyle = 'rgba(56,189,248,0.22)';
        ctx.fill();
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#0369a1';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'right';
        ctx.fillText('水平切割面：' + Math.round(state.cutH) + 'm', cx + rxMax + 18, cutY - 18);
        ctx.restore();

        // Top badge
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 14px ' + FONT;
        ctx.textAlign = 'left';
        ctx.fillText('立体山体（主峰约 550米）', 18, 26);
      }

      // Helper: draw marching-squares contours inside box
      function drawContourMap(box, contoursObj, levels, optsMap) {
        optsMap = optsMap || {};
        roundRect(ctx, box.x, box.y, box.w, box.h, 12);
        ctx.fillStyle = optsMap.bg || '#f7fee7';
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.save();
        roundRect(ctx, box.x, box.y, box.w, box.h, 12);
        ctx.clip();

        if (optsMap.underlay) optsMap.underlay();

        levels.forEach(function (lv) {
          var segs = contoursObj[lv] || [];
          ctx.beginPath();
          for (var i = 0; i < segs.length; i++) {
            var s = segs[i];
            var x1 = box.x + ((s[0] + 1) / 2) * box.w;
            var y1 = box.y + ((s[1] + 1) / 2) * box.h;
            var x2 = box.x + ((s[2] + 1) / 2) * box.w;
            var y2 = box.y + ((s[3] + 1) / 2) * box.h;
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
          }
          ctx.strokeStyle = lv === 0 ? '#0284c7' : (lv % 200 === 0 ? '#92400e' : '#b45309');
          ctx.lineWidth = lv === 0 ? 2 : (lv % 200 === 0 ? 1.8 : 1.15);
          ctx.stroke();
        });

        ctx.restore();
      }

      // ---- STEP 2: PARTS ----
      function renderParts() {
        var narrow = W < 540;
        var box = narrow
          ? { x: 12, y: 12, w: W - 24, h: H * 0.56 }
          : { x: 14, y: 14, w: W * 0.58, h: H - 28 };
        var card = narrow
          ? { x: 12, y: H * 0.60, w: W - 24, h: H * 0.37 }
          : { x: W * 0.61, y: 14, w: W * 0.37, h: H - 28 };

        drawContourMap(box, PARTS_CONTOURS, PARTS_LEVELS, { bg: '#fefce8' });

        function toScreen(nx, ny) {
          return [box.x + ((nx + 1) / 2) * box.w, box.y + ((ny + 1) / 2) * box.h];
        }

        // Draw river in valley (dashed blue)
        ctx.save();
        var v1 = toScreen(0.02, 0.08), v2 = toScreen(0.07, 0.78);
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(v1[0], v1[1]);
        ctx.quadraticCurveTo(box.x + box.w * 0.53, box.y + box.h * 0.68, v2[0], v2[1]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Draw cliff teeth mark near cliff
        var cl = toScreen(0.46, -0.34);
        ctx.strokeStyle = '#991b1b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cl[0] - 18, cl[1] - 8);
        ctx.lineTo(cl[0] + 18, cl[1] + 10);
        ctx.stroke();

        // Elevation hints on map
        ctx.fillStyle = '#78350f';
        ctx.font = 'bold 11px ' + FONT;
        ctx.textAlign = 'center';
        var e1 = toScreen(-0.42, -0.26); ctx.fillText('400', e1[0], e1[1]);
        var e2 = toScreen(-0.42, -0.48); ctx.fillText('200', e2[0], e2[1]);
        var e4 = toScreen(0.38, -0.06); ctx.fillText('▲ 460m', e4[0], e4[1] + 14);

        // Clickable 5 part pins
        PART_INFO.forEach(function (p) {
          var pt = toScreen(p.x, p.y);
          var isSel = state.partSel === p.id;
          if (isSel) {
            var rad = 18 + Math.sin(state.t * 5) * 3;
            ctx.fillStyle = 'rgba(245,158,11,0.25)';
            ctx.beginPath(); ctx.arc(pt[0], pt[1], rad, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = p.color; ctx.lineWidth = 2.5; ctx.stroke();
          }
          ctx.fillStyle = isSel ? p.color : '#ffffff';
          ctx.beginPath(); ctx.arc(pt[0], pt[1], 11, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = p.color; ctx.lineWidth = 2; ctx.stroke();

          ctx.fillStyle = isSel ? '#fff' : p.color;
          ctx.font = 'bold 12px ' + FONT;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          var shortN = p.name.slice(0, 2);
          ctx.fillText(shortN === '山顶' ? '▲' : shortN[1], pt[0], pt[1]);

          // Label pill next to pin
          ctx.textBaseline = 'alphabetic';
          ctx.fillStyle = isSel ? p.color : '#1e293b';
          ctx.font = 'bold 13px ' + FONT;
          ctx.fillText(shortN, pt[0], pt[1] - 16);

          state.hits.push({ kind: 'part', id: p.id, x: pt[0], y: pt[1], r: 22 });
        });

        // Right/Bottom Info Card
        var sel = PART_INFO.filter(function (x) { return x.id === state.partSel; })[0] || PART_INFO[0];
        roundRect(ctx, card.x, card.y, card.w, card.h, 12);
        ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.strokeStyle = sel.color; ctx.lineWidth = 2; ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = sel.color;
        ctx.font = 'bold 17px ' + FONT;
        ctx.fillText('📍 ' + sel.name, card.x + 14, card.y + (narrow ? 24 : 32));

        ctx.fillStyle = '#475569';
        ctx.font = 'bold 13px ' + FONT;
        ctx.fillText('等高线特征：', card.x + 14, card.y + (narrow ? 46 : 62));
        ctx.fillStyle = '#0f172a';
        ctx.font = '13px ' + FONT;
        ctx.fillText(sel.rule, card.x + 14, card.y + (narrow ? 66 : 84));

        // Mini visual mnemonic box
        var mbY = card.y + (narrow ? 76 : 102);
        var mbH = card.h - (narrow ? 86 : 116);
        if (mbH > 40) {
          roundRect(ctx, card.x + 12, mbY, card.w - 24, mbH, 10);
          ctx.fillStyle = '#fffbeb'; ctx.fill();
          ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 1.5; ctx.stroke();

          ctx.fillStyle = '#b45309';
          ctx.font = 'bold 13px ' + FONT;
          ctx.fillText('💡 判读口诀', card.x + 22, mbY + 20);
          ctx.fillStyle = '#78350f';
          ctx.font = '13px ' + FONT;
          var words = sel.tip.replace('口诀：', '');
          var maxChars = Math.max(12, Math.floor((card.w - 44) / 13.5));
          var line1 = words.slice(0, maxChars);
          var line2 = words.slice(maxChars);
          ctx.fillText(line1, card.x + 22, mbY + 40);
          if (line2 && mbH > 58) ctx.fillText(line2, card.x + 22, mbY + 58);
        }
      }

      // ---- STEP 3: SLOPE ----
      function renderSlope() {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, W, H);

        var padX = 34;
        var drawW = W - padX * 2;
        var profTop = 24, profBot = H * 0.48;
        var mapTop = H * 0.56, mapBot = H - 16;
        var mapCY = (mapTop + mapBot) / 2;
        var mapRY = (mapBot - mapTop) * 0.42;

        // Asymmetric mountain profile x in [-1, 1], peak at state.peakShift
        var pxPeak = state.peakShift; // e.g. -0.35
        function mtnH(nx) {
          var dx = nx - pxPeak;
          var sigma = dx < 0 ? (1 + pxPeak) * 0.48 : (1 - pxPeak) * 0.48;
          return 520 * Math.exp(-(dx * dx) / (2 * sigma * sigma));
        }
        function xOf(nx) { return padX + ((nx + 1) / 2) * drawW; }
        function yOf(h) { return profBot - (h / 560) * (profBot - profTop); }

        // Sky & profile grid
        ctx.fillStyle = '#e0f2fe';
        roundRect(ctx, padX - 10, profTop - 10, drawW + 20, profBot - profTop + 16, 10);
        ctx.fill();

        [100, 200, 300, 400, 500].forEach(function (lv) {
          var y = yOf(lv);
          ctx.strokeStyle = 'rgba(148,163,184,0.45)';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(padX, y); ctx.lineTo(padX + drawW, y); ctx.stroke();
          ctx.fillStyle = '#64748b'; ctx.font = '11px ' + FONT; ctx.textAlign = 'right';
          ctx.fillText(lv + 'm', padX - 4, y + 4);
        });

        // Filled mountain profile
        ctx.beginPath();
        ctx.moveTo(xOf(-1), profBot);
        for (var i = 0; i <= 100; i++) {
          var nx = -1 + (2 * i) / 100;
          ctx.lineTo(xOf(nx), yOf(mtnH(nx)));
        }
        ctx.lineTo(xOf(1), profBot);
        ctx.closePath();
        var mg = ctx.createLinearGradient(0, profTop, 0, profBot);
        mg.addColorStop(0, '#a16207');
        mg.addColorStop(0.45, '#84cc16');
        mg.addColorStop(1, '#22c55e');
        ctx.fillStyle = mg;
        ctx.fill();
        ctx.strokeStyle = '#15803d'; ctx.lineWidth = 2.5; ctx.stroke();

        // Contour map card below
        roundRect(ctx, padX - 10, mapTop - 6, drawW + 20, mapBot - mapTop + 10, 10);
        ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.5; ctx.stroke();

        // For each level 100..500, find left & right x intersections and draw vertical projection + contour ellipse
        var levels = [100, 200, 300, 400, 500];
        var cols = ['#16a34a', '#65a30d', '#ca8a04', '#ea580c', '#dc2626'];
        levels.forEach(function (lv, idx) {
          var sigmaL = (1 + pxPeak) * 0.48;
          var sigmaR = (1 - pxPeak) * 0.48;
          var k = Math.sqrt(Math.max(0, -2 * Math.log(lv / 520)));
          var xL = xOf(Math.max(-0.98, pxPeak - k * sigmaL));
          var xR = xOf(Math.min(0.98, pxPeak + k * sigmaR));
          var yP = yOf(lv);

          // Vertical dashed drop lines
          ctx.save();
          ctx.strokeStyle = 'rgba(100,116,139,0.35)';
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(xL, yP); ctx.lineTo(xL, mapCY);
          ctx.moveTo(xR, yP); ctx.lineTo(xR, mapCY);
          ctx.stroke();
          ctx.restore();

          // Contour ring spanning exact [xL, xR]
          var cxE = (xL + xR) / 2;
          var rxE = Math.max(4, (xR - xL) / 2);
          var ryE = mapRY * (1 - idx * 0.17);
          ctx.strokeStyle = cols[idx];
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(cxE, mapCY, rxE, ryE, 0, 0, Math.PI * 2);
          ctx.stroke();
        });

        // Two animated hikers! Left (steep, slower) vs Right (gentle, faster)
        var tSteep = Math.min(1, state.climbT * 0.65);
        var tGentle = Math.min(1, state.climbT * 1.15);
        var nxL = G.util.lerp(-0.92, pxPeak - 0.03, tSteep);
        var nxR = G.util.lerp(0.92, pxPeak + 0.03, tGentle);

        // Draw hikers
        function drawHiker(nx, label, col, mood) {
          var hx = xOf(nx), hy = yOf(mtnH(nx)) - 12;
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
          ctx.font = '13px ' + FONT; ctx.textAlign = 'center';
          ctx.fillText(mood, hx, hy - 14);
          ctx.fillStyle = col; ctx.font = 'bold 12px ' + FONT;
          ctx.fillText(label, hx, hy - 28);
        }
        drawHiker(nxL, '陡坡爬得慢', '#dc2626', '😓');
        drawHiker(nxR, '缓坡爬得快', '#0284c7', '😄');

        // Clear labels on contour map
        ctx.fillStyle = '#dc2626'; ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText('← 等高线密集 = 陡坡', padX + 4, mapBot - 6);
        ctx.fillStyle = '#0284c7'; ctx.textAlign = 'right';
        ctx.fillText('等高线稀疏 = 缓坡 →', padX + drawW - 4, mapBot - 6);
      }

      // ---- STEP 4: LAYER ----
      function renderLayer() {
        var narrow = W < 540;
        var box = narrow
          ? { x: 12, y: 12, w: W - 24, h: H * 0.56 }
          : { x: 14, y: 14, w: W * 0.58, h: H - 28 };
        var leg = narrow
          ? { x: 12, y: H * 0.60, w: W - 24, h: H * 0.37 }
          : { x: W * 0.61, y: 14, w: W * 0.37, h: H - 28 };
        state.layerBox = box;

        drawContourMap(box, LAYER_CONTOURS, LAYER_LEVELS, {
          bg: '#ffffff',
          underlay: function () {
            ctx.save();
            ctx.globalAlpha = state.layerAlpha;
            ctx.drawImage(layerImg, box.x, box.y, box.w, box.h);
            ctx.restore();
          }
        });

        // Probe pin
        var px = box.x + ((state.probe.x + 1) / 2) * box.w;
        var py = box.y + ((state.probe.y + 1) / 2) * box.h;
        var ph = Math.round(hLayer(state.probe.x, state.probe.y));
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();

        var tagX = Math.max(box.x + 54, Math.min(box.x + box.w - 54, px));
        var tagY = py > box.y + 40 ? py - 18 : py + 24;
        roundRect(ctx, tagX - 48, tagY - 12, 96, 22, 11);
        ctx.fillStyle = 'rgba(15,23,42,0.85)'; ctx.fill();
        ctx.fillStyle = '#fde047'; ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'center';
        ctx.fillText('海拔 ' + ph + 'm', tagX, tagY + 3);

        // Legend card
        roundRect(ctx, leg.x, leg.y, leg.w, leg.h, 12);
        ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.5; ctx.stroke();

        ctx.fillStyle = '#047857'; ctx.font = 'bold 14px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText('分层设色高度表（点击地图测海拔）', leg.x + 12, leg.y + 24);

        var items = [
          { col: '#f8fafc', border: '#94a3b8', elev: '> 1000m', name: '雪山 / 极高山' },
          { col: '#b45309', border: '#92400e', elev: '800~1000m', name: '高山 / 高原' },
          { col: '#fb923c', border: '#ea580c', elev: '500~800m', name: '山地' },
          { col: '#fde047', border: '#ca8a04', elev: '200~500m', name: '丘陵 / 低山' },
          { col: '#4ade80', border: '#16a34a', elev: '0~200m', name: '平原（绿色）' },
          { col: '#60a5fa', border: '#2563eb', elev: '< 0m', name: '海洋（越深越暗）' }
        ];
        var cols = narrow ? 2 : 1;
        var rows = Math.ceil(items.length / cols);
        var cw = (leg.w - 20) / cols;
        var ch = (leg.h - 34) / rows;
        items.forEach(function (it, idx) {
          var r = Math.floor(idx / cols), c = idx % cols;
          var ix = leg.x + 10 + c * cw, iy = leg.y + 32 + r * ch;
          ctx.fillStyle = it.col;
          roundRect(ctx, ix, iy + 2, 22, Math.min(20, ch - 6), 4);
          ctx.fill();
          ctx.strokeStyle = it.border; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'left';
          ctx.fillText(it.elev + ' ' + it.name, ix + 28, iy + Math.min(16, ch * 0.65));
        });
      }

      // ---- STEP 5: PROFILE ----
      function renderProfile() {
        var narrow = W < 540;
        var mBox = narrow
          ? { x: 12, y: 12, w: W - 24, h: H * 0.50 }
          : { x: 14, y: 14, w: W * 0.52, h: H - 28 };
        var pBox = narrow
          ? { x: 12, y: H * 0.55, w: W - 24, h: H * 0.42 }
          : { x: W * 0.55, y: 14, w: W * 0.43, h: H - 28 };
        state.profBox = mBox;

        drawContourMap(mBox, PARTS_CONTOURS, PARTS_LEVELS, { bg: '#fefce8' });

        function toScr(pt) {
          return [mBox.x + ((pt.x + 1) / 2) * mBox.w, mBox.y + ((pt.y + 1) / 2) * mBox.h];
        }
        var pA = toScr(state.profA), pB = toScr(state.profB);

        // Cut line AB
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 4]);
        ctx.beginPath(); ctx.moveTo(pA[0], pA[1]); ctx.lineTo(pB[0], pB[1]); ctx.stroke();
        ctx.setLineDash([]);

        // Draggable handles A & B
        [{ pt: pA, name: 'A', key: 'A' }, { pt: pB, name: 'B', key: 'B' }].forEach(function (h) {
          ctx.fillStyle = '#dc2626';
          ctx.beginPath(); ctx.arc(h.pt[0], h.pt[1], 13, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(h.name, h.pt[0], h.pt[1]);
          ctx.textBaseline = 'alphabetic';
          state.hits.push({ kind: 'profHandle', key: h.key, x: h.pt[0], y: h.pt[1], r: 22 });
        });

        // Profile chart panel
        roundRect(ctx, pBox.x, pBox.y, pBox.w, pBox.h, 12);
        ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.5; ctx.stroke();

        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 14px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText('A — B 地形剖面图（实时生成）', pBox.x + 14, pBox.y + 24);

        var gx = pBox.x + 42, gy = pBox.y + 38, gw = pBox.w - 58, gh = pBox.h - 68;
        // Elevation horizontal grid lines
        [0, 100, 200, 300, 400, 500].forEach(function (lv) {
          var y = gy + gh - (lv / 580) * gh;
          ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + gw, y); ctx.stroke();
          ctx.fillStyle = '#64748b'; ctx.font = '11px ' + FONT; ctx.textAlign = 'right';
          ctx.fillText(lv + 'm', gx - 5, y + 4);
        });

        // Sample elevation along AB
        var N = 80;
        ctx.beginPath();
        ctx.moveTo(gx, gy + gh);
        for (var i = 0; i <= N; i++) {
          var f = i / N;
          var sx = G.util.lerp(state.profA.x, state.profB.x, f);
          var sy = G.util.lerp(state.profA.y, state.profB.y, f);
          var elev = hParts(sx, sy);
          ctx.lineTo(gx + f * gw, gy + gh - (elev / 580) * gh);
        }
        ctx.lineTo(gx + gw, gy + gh);
        ctx.closePath();
        var pg = ctx.createLinearGradient(0, gy, 0, gy + gh);
        pg.addColorStop(0, '#b45309');
        pg.addColorStop(0.5, '#84cc16');
        pg.addColorStop(1, '#4ade80');
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.strokeStyle = '#15803d'; ctx.lineWidth = 2.5; ctx.stroke();

        // A & B labels on x-axis
        ctx.fillStyle = '#dc2626'; ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'center';
        ctx.fillText('A', gx, gy + gh + 18);
        ctx.fillText('B', gx + gw, gy + gh + 18);
        ctx.fillStyle = '#64748b'; ctx.font = '12px ' + FONT;
        ctx.fillText('水平距离', gx + gw / 2, gy + gh + 18);
      }

      function render() {
        state.hits = [];
        ctx.clearRect(0, 0, W, H);
        if (state.step === 'build') renderBuild();
        else if (state.step === 'parts') renderParts();
        else if (state.step === 'slope') renderSlope();
        else if (state.step === 'layer') renderLayer();
        else renderProfile();
      }

      function onPointerDown(e) {
        var rect = canvas.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        for (var i = 0; i < state.hits.length; i++) {
          var h = state.hits[i];
          if (h.kind === 'part' && Math.hypot(x - h.x, y - h.y) <= h.r) {
            state.partSel = h.id;
            buildControls();
            updateCaption();
            return;
          }
          if (h.kind === 'profHandle' && Math.hypot(x - h.x, y - h.y) <= h.r) {
            state.dragging = h.key;
            canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
            return;
          }
        }
        if (state.step === 'layer' && state.layerBox) {
          var b = state.layerBox;
          if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
            state.probe.x = G.util.clamp(((x - b.x) / b.w) * 2 - 1, -0.96, 0.96);
            state.probe.y = G.util.clamp(((y - b.y) / b.h) * 2 - 1, -0.96, 0.96);
            updateCaption();
          }
        }
      }

      function onPointerMove(e) {
        if (!state.dragging || !state.profBox) return;
        var rect = canvas.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var b = state.profBox;
        var nx = G.util.clamp(((x - b.x) / b.w) * 2 - 1, -0.92, 0.92);
        var ny = G.util.clamp(((y - b.y) / b.h) * 2 - 1, -0.92, 0.92);
        if (state.dragging === 'A') { state.profA.x = nx; state.profA.y = ny; }
        else if (state.dragging === 'B') { state.profB.x = nx; state.profB.y = ny; }
      }

      function onPointerUp() {
        state.dragging = null;
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('resize', resize);

      var rafId = 0, lastTs = 0;
      function loop(ts) {
        var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
        lastTs = ts;
        state.t += dt;
        if (state.step === 'build' && state.buildPlaying) {
          state.cutH += dt * 95;
          if (state.cutH > 545) state.cutH = 60;
          if (buildSlider) buildSlider.value = String(Math.round(state.cutH));
          if (buildVal) buildVal.textContent = Math.round(state.cutH) + ' 米';
        }
        if (state.step === 'slope' && state.climbPlaying) {
          state.climbT += dt * 0.22;
          if (state.climbT > 1.65) state.climbT = 0;
        }
        render();
        rafId = requestAnimationFrame(loop);
      }

      setStep(state.step);
      rafId = requestAnimationFrame(loop);

      return {
        destroy: function () {
          cancelAnimationFrame(rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          canvas.removeEventListener('pointerup', onPointerUp);
          canvas.removeEventListener('pointercancel', onPointerUp);
          window.removeEventListener('resize', resize);
          el.innerHTML = '';
        }
      };
    }
  });
})();
