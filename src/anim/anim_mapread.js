(function () {
  var G = window.GEO;
  if (!G || !G.anims) return;

  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';
  var STEPS = [
    { id: 'scale', label: '比例尺' },
    { id: 'direction', label: '三种定向法' },
    { id: 'legend', label: '图例与注记' }
  ];

  function injectStyle() {
    if (document.getElementById('style-an-map')) return;
    var s = document.createElement('style');
    s.id = 'style-an-map';
    s.textContent =
      '.an-map-root{font-family:' + FONT + ';color:#1e293b;user-select:none;-webkit-user-select:none}' +
      '.an-map-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}' +
      '.an-map-tab{border:none;border-radius:999px;padding:6px 14px;font-size:13px;font-weight:600;cursor:pointer;background:#e0f2fe;color:#0369a1;transition:all .15s;font-family:inherit}' +
      '.an-map-tab:hover{background:#bae6fd}' +
      '.an-map-tab.active{background:linear-gradient(135deg,#0284c7,#0ea5e9);color:#fff;box-shadow:0 2px 8px rgba(2,132,199,.3)}' +
      '.an-map-stage{position:relative;border-radius:14px;overflow:hidden;background:#f0f9ff;border:1px solid #bae6fd}' +
      '.an-map-cap{margin-top:8px;padding:8px 12px;border-radius:10px;background:#fefce8;border:1px solid #fde047;font-size:14px;line-height:1.45;color:#713f12}' +
      '.an-map-ctrl{margin-top:8px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0}' +
      '.an-map-btn{border:1px solid #cbd5e1;border-radius:8px;padding:6px 11px;font-size:13px;font-weight:600;cursor:pointer;background:#fff;color:#1e293b;font-family:inherit;transition:all .15s}' +
      '.an-map-btn:hover{background:#f1f5f9}' +
      '.an-map-btn.active{background:#0284c7;color:#fff;border-color:#0284c7}' +
      '.an-map-slider-wrap{display:flex;align-items:center;gap:8px;flex:1;min-width:170px}' +
      '.an-map-slider{flex:1;accent-color:#0284c7;cursor:pointer;height:6px}' +
      '.an-map-val{font-size:13px;font-weight:700;color:#0369a1;min-width:78px;text-align:right;white-space:nowrap}';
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

  function formatNum(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function dirNameFromAngle(dx, dy) {
    // dx > 0 East, dy < 0 North (screen coords)
    var ang = Math.atan2(-dy, dx) * 180 / Math.PI; // 0=E, 90=N, 180=W, -90=S
    if (ang >= -22.5 && ang < 22.5) return '正东';
    if (ang >= 22.5 && ang < 67.5) return '东北';
    if (ang >= 67.5 && ang < 112.5) return '正北';
    if (ang >= 112.5 && ang < 157.5) return '西北';
    if (ang >= 157.5 || ang < -157.5) return '正西';
    if (ang >= -157.5 && ang < -112.5) return '西南';
    if (ang >= -112.5 && ang < -67.5) return '正南';
    return '东南';
  }

  var LEGEND_ITEMS = [
    { id: 'capital', name: '首都', note: '北京', x: 0.25, y: 0.26, desc: '五角星加圆圈代表国家首都' },
    { id: 'city', name: '一般城市', note: '青山镇', x: 0.72, y: 0.34, desc: '圆圈代表一般城镇或城市' },
    { id: 'rail', name: '铁路', note: '京广线', x: 0.45, y: 0.24, desc: '黑白相间的线段表示铁路' },
    { id: 'river', name: '河流与湖泊', note: '清溪河', x: 0.48, y: 0.56, desc: '蓝色曲线表示河流，蓝色面块表示湖泊' },
    { id: 'peak', name: '山峰', note: '玉龙峰 3280m', x: 0.24, y: 0.68, desc: '黑色三角形表示山峰，旁边数字是海拔注记' },
    { id: 'wall', name: '长城', note: '古长城', x: 0.68, y: 0.18, desc: '带城垛的线条表示长城' },
    { id: 'desert', name: '沙漠', note: '金沙地', x: 0.76, y: 0.72, desc: '成片的细小圆点表示沙漠' }
  ];

  G.anims.register('mapread', {
    title: '地图的基本要素',
    create: function (el, opts) {
      opts = opts || {};
      injectStyle();
      el.innerHTML = '';

      var root = G.util.el('div', 'an-map-root');
      var tabsEl = G.util.el('div', 'an-map-tabs');
      var stageEl = G.util.el('div', 'an-map-stage');
      var capEl = G.util.el('div', 'an-map-cap');
      var ctrlEl = G.util.el('div', 'an-map-ctrl');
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

      function resize() {
        var w = stageEl.clientWidth || 600;
        var h = w < 540 ? Math.min(Math.round(w * 1.12), 500) : Math.min(Math.round(w * 0.58), 460);
        var dpr = window.devicePixelRatio || 1;
        canvas.style.height = h + 'px';
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        W = w; H = h;
      }
      resize();

      var state = {
        step: (opts.step && STEPS.some(function (s) { return s.id === opts.step; })) ? opts.step : 'scale',
        zoom: 22, // 0 = China (1:50,000,000), 100 = Campus (1:5,000)
        dirMode: 'general', // general | pointer | grid
        northDeg: 35, // rotation for pointer mode
        genFrom: 0, // 学校
        genTo: 2, // 图书馆
        gridFrom: 0, // A
        gridTo: 3, // D
        legendSel: 'peak',
        legendFilter: 'all', // all | symbol | note
        t: 0,
        hits: []
      };

      var tabBtns = {};
      STEPS.forEach(function (st) {
        var b = G.util.el('button', 'an-map-tab', st.label);
        b.onclick = function () { setStep(st.id); };
        tabsEl.appendChild(b);
        tabBtns[st.id] = b;
      });

      function zoomToDenom(z) {
        // log interpolation from 50,000,000 (z=0) to 5,000 (z=100)
        var exp = 7.7 - (z / 100) * 4.0; // 10^7.7 (~50M) to 10^3.7 (~5000)
        var raw = Math.pow(10, exp);
        // snap nicely to clean digits
        var mag = Math.pow(10, Math.floor(Math.log10(raw)));
        var lead = Math.round(raw / mag);
        if (lead >= 8) lead = 10;
        else if (lead >= 4) lead = 5;
        else if (lead >= 2) lead = 2;
        else lead = 1;
        return lead * mag;
      }

      function updateCaption() {
        if (state.step === 'scale') {
          var d = zoomToDenom(state.zoom);
          var level = d >= 10000000 ? '小比例尺（范围大、内容简略）' : (d >= 500000 ? '中比例尺（范围与内容适中）' : '大比例尺（范围小、内容非常详细）');
          capEl.textContent = '📏 当前为 1:' + formatNum(d) + ' —— ' + level + '。规律：图幅相同时，比例尺越大，表示范围越小，内容越详细！';
        } else if (state.step === 'direction') {
          if (state.dirMode === 'general') {
            capEl.textContent = '🧭 一般定向法：没有指向标和经纬网时，按“上北下南，左西右东”判读。点击地图上的地点试试！';
          } else if (state.dirMode === 'pointer') {
            capEl.textContent = '⬆️ 指向标定向法：指向标箭头永远指向北方！把指向标平移到观测点，就能轻松定方向。拖动滑块旋转指向标！';
          } else {
            capEl.textContent = '🌐 经纬网定向法：经线指示南北方向，纬线指示东西方向。点击任意两个字母点查看它们的相对方向！';
          }
        } else {
          var it = LEGEND_ITEMS.filter(function (x) { return x.id === state.legendSel; })[0] || LEGEND_ITEMS[0];
          capEl.textContent = '🗺️ 图例是地图的“语言”（符号），注记是文字和数字。当前选中【' + it.name + '】：' + it.desc + '（注记：' + it.note + '）。';
        }
      }

      var zoomSlider, zoomValEl, angleSlider, angleValEl;

      function buildControls() {
        ctrlEl.innerHTML = '';
        if (state.step === 'scale') {
          var presets = [
            { label: '中国全图(小)', z: 4 },
            { label: '京津冀(中)', z: 48 },
            { label: '阳光校园(大)', z: 92 }
          ];
          presets.forEach(function (p) {
            var b = G.util.el('button', 'an-map-btn', p.label);
            b.onclick = function () {
              state.zoom = p.z;
              if (zoomSlider) zoomSlider.value = String(p.z);
              if (zoomValEl) zoomValEl.textContent = '1:' + formatNum(zoomToDenom(p.z));
              updateCaption();
            };
            ctrlEl.appendChild(b);
          });
          var sw = G.util.el('div', 'an-map-slider-wrap');
          var lb = G.util.el('span', '', '缩放');
          lb.style.fontSize = '13px'; lb.style.fontWeight = '600'; lb.style.color = '#475569';
          zoomSlider = document.createElement('input');
          zoomSlider.type = 'range'; zoomSlider.min = '0'; zoomSlider.max = '100';
          zoomSlider.value = String(state.zoom);
          zoomSlider.className = 'an-map-slider';
          zoomSlider.oninput = function () {
            state.zoom = Number(zoomSlider.value);
            zoomValEl.textContent = '1:' + formatNum(zoomToDenom(state.zoom));
            updateCaption();
          };
          zoomValEl = G.util.el('span', 'an-map-val', '1:' + formatNum(zoomToDenom(state.zoom)));
          sw.appendChild(lb); sw.appendChild(zoomSlider); sw.appendChild(zoomValEl);
          ctrlEl.appendChild(sw);
        } else if (state.step === 'direction') {
          [
            { id: 'general', label: '① 一般定向法' },
            { id: 'pointer', label: '② 指向标定向法' },
            { id: 'grid', label: '③ 经纬网定向法' }
          ].forEach(function (m) {
            var b = G.util.el('button', 'an-map-btn' + (state.dirMode === m.id ? ' active' : ''), m.label);
            b.onclick = function () {
              state.dirMode = m.id;
              buildControls();
              updateCaption();
            };
            ctrlEl.appendChild(b);
          });
          if (state.dirMode === 'pointer') {
            var sw2 = G.util.el('div', 'an-map-slider-wrap');
            var lb2 = G.util.el('span', '', '旋转指向标');
            lb2.style.fontSize = '13px'; lb2.style.fontWeight = '600'; lb2.style.color = '#475569';
            angleSlider = document.createElement('input');
            angleSlider.type = 'range'; angleSlider.min = '-180'; angleSlider.max = '180';
            angleSlider.value = String(state.northDeg);
            angleSlider.className = 'an-map-slider';
            angleSlider.oninput = function () {
              state.northDeg = Number(angleSlider.value);
              angleValEl.textContent = state.northDeg + '°';
            };
            angleValEl = G.util.el('span', 'an-map-val', state.northDeg + '°');
            sw2.appendChild(lb2); sw2.appendChild(angleSlider); sw2.appendChild(angleValEl);
            ctrlEl.appendChild(sw2);
          }
        } else {
          [
            { id: 'all', label: '全部显示' },
            { id: 'symbol', label: '高亮图例(符号)' },
            { id: 'note', label: '高亮注记(文字数字)' }
          ].forEach(function (f) {
            var b = G.util.el('button', 'an-map-btn' + (state.legendFilter === f.id ? ' active' : ''), f.label);
            b.onclick = function () {
              state.legendFilter = f.id;
              buildControls();
            };
            ctrlEl.appendChild(b);
          });
        }
      }

      function setStep(stepId) {
        state.step = stepId;
        STEPS.forEach(function (st) {
          tabBtns[st.id].className = 'an-map-tab' + (st.id === stepId ? ' active' : '');
        });
        buildControls();
        updateCaption();
      }

      // ---- STEP 1: SCALE ----
      function drawCampusMap(bx, by, bw, bh, zoomFrac) {
        // zoomFrac 0..1 inside campus view
        var sc = 0.85 + zoomFrac * 0.7;
        ctx.save();
        roundRect(ctx, bx, by, bw, bh, 10);
        ctx.clip();
        ctx.fillStyle = '#e8f5e9';
        ctx.fillRect(bx, by, bw, bh);

        var cx = bx + bw / 2, cy = by + bh / 2;
        ctx.translate(cx, cy);
        ctx.scale(sc, sc);

        // Roads
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-bw, -14, bw * 2, 28);
        ctx.fillRect(-14, -bh, 28, bh * 2);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(-bw, 0); ctx.lineTo(bw, 0);
        ctx.moveTo(0, -bh); ctx.lineTo(0, bh);
        ctx.stroke();
        ctx.setLineDash([]);

        // School compound (top-left)
        roundRect(ctx, -140, -110, 115, 86, 8);
        ctx.fillStyle = '#fef3c7'; ctx.fill();
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.stroke();
        // Teaching building
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(-126, -96, 86, 26);
        // Playground track
        roundRect(ctx, -124, -60, 82, 28, 12);
        ctx.fillStyle = '#4ade80'; ctx.fill();
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3; ctx.stroke();

        // Park & Lake (top-right)
        roundRect(ctx, 26, -110, 115, 86, 10);
        ctx.fillStyle = '#bbf7d0'; ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.ellipse(88, -66, 32, 18, 0.2, 0, Math.PI * 2); ctx.fill();

        // Library & Subway (bottom-left)
        roundRect(ctx, -140, 26, 115, 76, 8);
        ctx.fillStyle = '#dbeafe'; ctx.fill();
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(-118, 42, 68, 34);

        // Residential (bottom-right)
        roundRect(ctx, 26, 26, 115, 76, 8);
        ctx.fillStyle = '#f3e8ff'; ctx.fill();
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(40, 38, 36, 22);
        ctx.fillRect(88, 38, 36, 22);
        ctx.fillRect(40, 68, 84, 22);

        // Labels (unscaled font readability)
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 12px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('🏫 阳光中学', -82, -78);
        ctx.fillText('操场', -82, -42);
        ctx.fillText('🌳 翠湖公园', 84, -92);
        ctx.fillText('📚 图书馆', -82, 63);
        ctx.fillText('🏠 幸福小区', 84, 83);
        ctx.fillStyle = '#475569';
        ctx.font = '11px ' + FONT;
        ctx.fillText('长安街', 68, 4);

        ctx.restore();
      }

      function renderScale() {
        var narrow = W < 540;
        var mx, my, mw, mh, px, py, pw, ph;
        if (narrow) {
          mx = 12; my = 10; mw = W - 24; mh = H * 0.42;
          px = 12; py = H * 0.45; pw = W - 24; ph = H * 0.52;
        } else {
          mx = 14; my = 14; mw = W * 0.56; mh = H - 28;
          px = W * 0.59; py = 14; pw = W * 0.39; ph = H - 28;
        }

        // Map viewport
        roundRect(ctx, mx, my, mw, mh, 10);
        ctx.fillStyle = '#dbeafe';
        ctx.fill();

        if (state.zoom < 60) {
          var t = state.zoom / 60; // 0..1
          var lonMin = G.util.lerp(73, 112.5, t);
          var lonMax = G.util.lerp(136, 120.5, t);
          var latMin = G.util.lerp(15, 37.5, t);
          var latMax = G.util.lerp(54, 42.3, t);

          ctx.save();
          roundRect(ctx, mx, my, mw, mh, 10);
          ctx.clip();
          var fit = G.geo.fitFlat('china', { x: mx + 6, y: my + 6, w: mw - 12, h: mh - 12 }, [lonMin, latMin, lonMax, latMax]);
          G.geo.drawFlat(ctx, 'china', fit, {
            land: '#a7e08c',
            border: '#4d7c0f',
            borderWidth: 0.9,
            highlight: { '北京': '#fb923c', '天津': '#fdba74', '河北': '#bef264' }
          });

          // Beijing star
          var bj = fit.project(116.4, 39.9);
          ctx.fillStyle = '#dc2626';
          ctx.beginPath(); ctx.arc(bj[0], bj[1], 5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8; ctx.stroke();
          ctx.fillStyle = '#991b1b';
          ctx.font = 'bold 13px ' + FONT;
          ctx.textAlign = 'left';
          ctx.fillText('★ 北京', bj[0] + 8, bj[1] + 4);

          if (t > 0.55) {
            var tj = fit.project(117.2, 39.1);
            ctx.fillStyle = '#1e293b';
            ctx.font = '12px ' + FONT;
            ctx.fillText('● 天津', tj[0] + 6, tj[1] + 12);
            var sjz = fit.project(114.5, 38.0);
            ctx.fillText('● 石家庄', sjz[0] + 5, sjz[1] + 4);
          }
          ctx.restore();
        } else {
          drawCampusMap(mx, my, mw, mh, (state.zoom - 60) / 40);
        }

        // Map border + live title badge
        roundRect(ctx, mx, my, mw, mh, 10);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.stroke();

        var badgeTxt = state.zoom < 30 ? '中国全图（范围大）' : (state.zoom < 60 ? '京津冀地区（范围中）' : '阳光校园周边（范围小）');
        roundRect(ctx, mx + 10, my + 10, 154, 26, 13);
        ctx.fillStyle = 'rgba(15,23,42,0.75)';
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText(badgeTxt, mx + 87, my + 27);

        // Right/Bottom Scale Dashboard
        roundRect(ctx, px, py, pw, ph, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        var denom = zoomToDenom(state.zoom);
        var cmKm = denom / 100000; // 1cm represents cmKm km
        var unitStr = cmKm >= 1 ? (cmKm + ' 千米') : ((denom / 100) + ' 米');

        ctx.textAlign = 'left';
        ctx.fillStyle = '#0369a1';
        ctx.font = 'bold 15px ' + FONT;
        ctx.fillText('比例尺的三种表示形式', px + 14, py + 26);

        var y0 = py + (narrow ? 44 : 50);
        var gap = narrow ? 25 : 38;

        // 1. Numeric
        ctx.fillStyle = '#64748b'; ctx.font = 'bold 13px ' + FONT;
        ctx.fillText('① 数字式：', px + 14, y0);
        ctx.fillStyle = '#dc2626'; ctx.font = 'bold 15px ' + FONT;
        ctx.fillText('1 : ' + formatNum(denom), px + 88, y0);

        // 2. Text
        ctx.fillStyle = '#64748b'; ctx.font = 'bold 13px ' + FONT;
        ctx.fillText('② 文字式：', px + 14, y0 + gap);
        ctx.fillStyle = '#0f172a'; ctx.font = '13px ' + FONT;
        ctx.fillText('图上1厘米代表实地 ' + unitStr, px + 88, y0 + gap);

        // 3. Graphic bar
        ctx.fillStyle = '#64748b'; ctx.font = 'bold 13px ' + FONT;
        ctx.fillText('③ 线段式：', px + 14, y0 + gap * 2);
        var bx0 = px + 90, by0 = y0 + gap * 2 - 10, segW = Math.min(54, (pw - 115) / 2);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(bx0, by0, segW, 9);
        ctx.fillStyle = '#fff'; ctx.fillRect(bx0 + segW, by0, segW, 9);
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.5;
        ctx.strokeRect(bx0, by0, segW * 2, 9);
        ctx.fillStyle = '#1e293b'; ctx.font = '12px ' + FONT; ctx.textAlign = 'center';
        ctx.fillText('0', bx0, by0 + 22);
        ctx.fillText(cmKm >= 1 ? cmKm : (denom / 100), bx0 + segW, by0 + 22);
        ctx.fillText((cmKm >= 1 ? (cmKm * 2) + '千米' : ((denom / 100) * 2) + '米'), bx0 + segW * 2, by0 + 22);

        // Comparison meters
        var mTop = y0 + gap * 2 + (narrow ? 32 : 52);
        var bars = [
          { label: '比例尺大小', val: state.zoom / 100, col: '#0284c7', lo: '小', hi: '大' },
          { label: '表示的范围', val: 1 - state.zoom / 100, col: '#f59e0b', lo: '小', hi: '大' },
          { label: '内容的详略', val: state.zoom / 100, col: '#16a34a', lo: '简略', hi: '详细' }
        ];
        var bhRow = narrow ? 22 : 34;
        bars.forEach(function (b, idx) {
          var ry = mTop + idx * bhRow;
          if (ry + 16 > py + ph) return;
          ctx.textAlign = 'left';
          ctx.fillStyle = '#334155'; ctx.font = 'bold 13px ' + FONT;
          ctx.fillText(b.label, px + 14, ry + 12);
          var barX = px + 92, barW = pw - 148;
          roundRect(ctx, barX, ry + 2, barW, 12, 6);
          ctx.fillStyle = '#e2e8f0'; ctx.fill();
          roundRect(ctx, barX, ry + 2, Math.max(10, barW * b.val), 12, 6);
          ctx.fillStyle = b.col; ctx.fill();
          ctx.fillStyle = b.col; ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'right';
          ctx.fillText(b.val > 0.55 ? b.hi : (b.val < 0.45 ? b.lo : '中'), px + pw - 12, ry + 12);
        });
      }

      // ---- STEP 2: DIRECTION ----
      var GEN_PLACES = [
        { name: '学校', icon: '🏫', x: 0.48, y: 0.52 },
        { name: '公园', icon: '🌳', x: 0.22, y: 0.26 },
        { name: '图书馆', icon: '📚', x: 0.76, y: 0.26 },
        { name: '医院', icon: '🏥', x: 0.22, y: 0.78 },
        { name: '火车站', icon: '🚆', x: 0.76, y: 0.76 },
        { name: '邮局', icon: '📮', x: 0.48, y: 0.18 }
      ];

      function drawCompassRose(cx, cy, r, rotDeg) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((rotDeg || 0) * Math.PI / 180);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2; ctx.stroke();

        // N-S-E-W arrows
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.moveTo(0, -r * 0.82); ctx.lineTo(-6, 0); ctx.lineTo(6, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.moveTo(0, r * 0.82); ctx.lineTo(-6, 0); ctx.lineTo(6, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-r * 0.72, 0); ctx.lineTo(r * 0.72, 0); ctx.stroke();

        ctx.fillStyle = '#dc2626'; ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('北', 0, -r - 10);
        ctx.fillStyle = '#475569'; ctx.font = '12px ' + FONT;
        ctx.fillText('南', 0, r + 10);
        ctx.fillText('西', -r - 10, 0);
        ctx.fillText('东', r + 10, 0);
        ctx.restore();
      }

      function renderDirection() {
        ctx.fillStyle = '#f0fdf4';
        ctx.fillRect(0, 0, W, H);

        if (state.dirMode === 'general') {
          // Subtle grid
          ctx.strokeStyle = '#dcfce7'; ctx.lineWidth = 1;
          for (var gx = 40; gx < W; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
          for (var gy = 40; gy < H; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

          // Draw roads connecting center
          ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.moveTo(W * 0.12, H * 0.52); ctx.lineTo(W * 0.88, H * 0.52);
          ctx.moveTo(W * 0.48, H * 0.10); ctx.lineTo(W * 0.48, H * 0.90);
          ctx.stroke();

          var pFrom = GEN_PLACES[state.genFrom];
          var pTo = GEN_PLACES[state.genTo];
          var fx = pFrom.x * W, fy = pFrom.y * H;
          var tx = pTo.x * W, ty = pTo.y * H;

          // Compass cross centered on pFrom (reference point)
          ctx.save();
          ctx.strokeStyle = 'rgba(2,132,199,0.45)';
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(fx - 70, fy); ctx.lineTo(fx + 70, fy);
          ctx.moveTo(fx, fy - 70); ctx.lineTo(fx, fy + 70);
          ctx.stroke();
          ctx.restore();

          // Vector arrow from pFrom to pTo
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(tx, ty); ctx.stroke();
          var ang = Math.atan2(ty - fy, tx - fx);
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.moveTo(tx - Math.cos(ang) * 20, ty - Math.sin(ang) * 20);
          ctx.lineTo(tx - Math.cos(ang) * 32 - Math.sin(ang) * 7, ty - Math.sin(ang) * 32 + Math.cos(ang) * 7);
          ctx.lineTo(tx - Math.cos(ang) * 32 + Math.sin(ang) * 7, ty - Math.sin(ang) * 32 - Math.cos(ang) * 7);
          ctx.closePath(); ctx.fill();

          // Places
          GEN_PLACES.forEach(function (pl, idx) {
            var x = pl.x * W, y = pl.y * H;
            var isFrom = idx === state.genFrom, isTo = idx === state.genTo;
            ctx.fillStyle = isFrom ? '#dbeafe' : (isTo ? '#fee2e2' : '#ffffff');
            ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = isFrom ? '#2563eb' : (isTo ? '#ef4444' : '#94a3b8');
            ctx.lineWidth = (isFrom || isTo) ? 3 : 1.5;
            ctx.stroke();

            ctx.font = '18px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(pl.icon, x, y - 1);
            ctx.fillStyle = '#0f172a'; ctx.font = 'bold 13px ' + FONT;
            ctx.fillText(pl.name, x, y + 32);

            state.hits.push({ kind: 'gen', idx: idx, x: x, y: y, r: 28 });
          });

          drawCompassRose(W - 56, 56, 26, 0);

          // Result banner
          var dirStr = dirNameFromAngle(tx - fx, ty - fy);
          roundRect(ctx, 14, 14, Math.min(W - 120, 310), 34, 17);
          ctx.fillStyle = 'rgba(15,23,42,0.84)'; ctx.fill();
          ctx.fillStyle = '#fde047'; ctx.font = 'bold 14px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(pTo.name + ' 在 ' + pFrom.name + ' 的 ' + dirStr + '方向', 28, 31);
        } else if (state.dirMode === 'pointer') {
          // Scenic village map with river & road
          ctx.fillStyle = '#ecfccb';
          ctx.fillRect(0, 0, W, H);

          // Winding river
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 18; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(W * 0.12, H * 0.85);
          ctx.quadraticCurveTo(W * 0.45, H * 0.55, W * 0.86, H * 0.25);
          ctx.stroke();
          ctx.fillStyle = '#0369a1'; ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'center';
          ctx.fillText('清清河 →', W * 0.68, H * 0.43);

          // Road
          ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(W * 0.16, H * 0.36); ctx.lineTo(W * 0.82, H * 0.72);
          ctx.stroke();

          var ax = W * 0.34, ay = H * 0.46; // 村庄 A
          var bx = W * 0.68, by = H * 0.64; // 学校 B

          // Translated North-South-East-West cross centered at A (rotated by northDeg!)
          var rad = state.northDeg * Math.PI / 180;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(rad);
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(0, -85); ctx.lineTo(0, 85);
          ctx.moveTo(-85, 0); ctx.lineTo(85, 0);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#dc2626'; ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'center';
          ctx.fillText('北', 0, -92);
          ctx.fillStyle = '#475569';
          ctx.fillText('南', 0, 100);
          ctx.fillText('西', -96, 4);
          ctx.fillText('东', 96, 4);
          ctx.restore();

          // Arrow from A to B
          ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();

          // A & B markers
          [{ x: ax, y: ay, icon: '🏠', name: '李村' }, { x: bx, y: by, icon: '🏫', name: '小学' }].forEach(function (pt) {
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(pt.x, pt.y, 20, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.font = '18px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(pt.icon, pt.x, pt.y);
            ctx.fillStyle = '#0f172a'; ctx.font = 'bold 13px ' + FONT;
            ctx.fillText(pt.name, pt.x, pt.y + 30);
          });

          // Prominent rotatable North Arrow in upper right
          drawCompassRose(W - 60, 62, 28, state.northDeg);

          // Compute direction of B relative to A in the rotated frame
          var dx = bx - ax, dy = by - ay;
          // Rotate vector by -rad so that North is up (0, -1)
          var rx = dx * Math.cos(-rad) - dy * Math.sin(-rad);
          var ry = dx * Math.sin(-rad) + dy * Math.cos(-rad);
          var relDir = dirNameFromAngle(rx, ry);

          roundRect(ctx, 14, 14, Math.min(W - 135, 340), 36, 18);
          ctx.fillStyle = 'rgba(15,23,42,0.85)'; ctx.fill();
          ctx.fillStyle = '#fde047'; ctx.font = 'bold 14px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText('平移指向标：小学 在 李村 的 ' + relDir + '方向', 28, 32);
        } else {
          // Grid mode: Northern Hemisphere conic graticule (North Pole above -> 40°N top, 20°N bottom)
          ctx.fillStyle = '#eff6ff';
          ctx.fillRect(0, 0, W, H);

          var cx = W * 0.5, cy = -H * 0.55;
          var lats = [40, 30, 20];
          var lons = [100, 110, 120, 130];
          var R40 = H * 0.80;
          var dR = H * 0.22;

          function gridPt(lon, lat) {
            // Higher latitude = closer to North Pole (top) = smaller radius from (cx, cy)
            var r = R40 + ((40 - lat) / 10) * dR;
            var a = ((lon - 115) * 0.95) * Math.PI / 180;
            return [cx + Math.sin(a) * r, cy + Math.cos(a) * r];
          }

          // Draw parallels (latitudes)
          lats.forEach(function (lat) {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.2;
            ctx.beginPath();
            for (var lo = 96; lo <= 134; lo += 2) {
              var p = gridPt(lo, lat);
              if (lo === 96) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
            }
            ctx.stroke();
            var lp = gridPt(95, lat);
            ctx.fillStyle = '#0369a1'; ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'right';
            ctx.fillText(lat + '°N', lp[0] - 6, lp[1] + 4);
          });

          // Draw meridians (longitudes)
          lons.forEach(function (lon) {
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2.2;
            ctx.beginPath();
            var p0 = gridPt(lon, 44);
            var p1 = gridPt(lon, 16);
            ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]);
            ctx.stroke();
            ctx.fillStyle = '#c2410c'; ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'center';
            ctx.fillText(lon + '°E', p1[0], p1[1] + 18);
          });

          var pts = [
            { name: 'A', lon: 110, lat: 40 },
            { name: 'B', lon: 130, lat: 40 },
            { name: 'C', lon: 100, lat: 20 },
            { name: 'D', lon: 120, lat: 30 }
          ];

          var gFrom = pts[state.gridFrom], gTo = pts[state.gridTo];
          var pf = gridPt(gFrom.lon, gFrom.lat);
          var pt = gridPt(gTo.lon, gTo.lat);

          // Highlight path along meridian then parallel
          var pMid = gridPt(gFrom.lon, gTo.lat);
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.5; ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(pf[0], pf[1]); ctx.lineTo(pMid[0], pMid[1]); ctx.lineTo(pt[0], pt[1]);
          ctx.stroke();
          ctx.setLineDash([]);

          pts.forEach(function (q, idx) {
            var p = gridPt(q.lon, q.lat);
            var isF = idx === state.gridFrom, isT = idx === state.gridTo;
            ctx.fillStyle = isF ? '#2563eb' : (isT ? '#ef4444' : '#ffffff');
            ctx.beginPath(); ctx.arc(p[0], p[1], 16, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = isF ? '#1d4ed8' : (isT ? '#b91c1c' : '#334155');
            ctx.lineWidth = 2.5; ctx.stroke();
            ctx.fillStyle = (isF || isT) ? '#fff' : '#0f172a';
            ctx.font = 'bold 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(q.name, p[0], p[1]);
            state.hits.push({ kind: 'grid', idx: idx, x: p[0], y: p[1], r: 22 });
          });

          // Direction result
          var ns = gTo.lat > gFrom.lat ? '北' : (gTo.lat < gFrom.lat ? '南' : '');
          var ew = gTo.lon > gFrom.lon ? '东' : (gTo.lon < gFrom.lon ? '西' : '');
          var dRes = (ew && ns) ? (ew + ns) : ('正' + (ns || ew || '重合'));
          roundRect(ctx, 14, 14, Math.min(W - 28, 360), 36, 18);
          ctx.fillStyle = 'rgba(15,23,42,0.86)'; ctx.fill();
          ctx.fillStyle = '#fde047'; ctx.font = 'bold 14px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(gTo.name + ' 点在 ' + gFrom.name + ' 点的 ' + dRes + '方向（经线定南北·纬线定东西）', 26, 32);
        }
      }

      // ---- STEP 3: LEGEND ----
      function drawLegendSymbol(ctx, id, x, y, scale) {
        var s = scale || 1;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(s, s);
        if (id === 'capital') {
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = '#dc2626'; ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('★', 0, 1);
        } else if (id === 'city') {
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(0, 0, 2.8, 0, Math.PI * 2); ctx.fill();
        } else if (id === 'rail') {
          ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.stroke();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.setLineDash([6, 6]);
          ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.stroke();
          ctx.setLineDash([]);
        } else if (id === 'river') {
          ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(-15, 3); ctx.quadraticCurveTo(-4, -6, 4, 2); ctx.quadraticCurveTo(10, 8, 16, -2); ctx.stroke();
        } else if (id === 'peak') {
          ctx.fillStyle = '#334155';
          ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(-9, 7); ctx.lineTo(9, 7); ctx.closePath(); ctx.fill();
        } else if (id === 'wall') {
          ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(-15, 3); ctx.lineTo(15, 3); ctx.stroke();
          [-10, -2, 6].forEach(function (cx) { ctx.fillStyle = '#92400e'; ctx.fillRect(cx, -3, 5, 6); });
        } else if (id === 'desert') {
          ctx.fillStyle = '#d97706';
          [[-9, -3], [-2, -5], [6, -2], [-6, 4], [2, 3], [9, 5]].forEach(function (pt) {
            ctx.beginPath(); ctx.arc(pt[0], pt[1], 2, 0, Math.PI * 2); ctx.fill();
          });
        }
        ctx.restore();
      }

      function renderLegend() {
        var narrow = W < 540;
        var mx, my, mw, mh, lx, ly, lw, lh;
        if (narrow) {
          mx = 12; my = 12; mw = W - 24; mh = H * 0.56;
          lx = 12; ly = H * 0.60; lw = W - 24; lh = H * 0.37;
        } else {
          mx = 14; my = 14; mw = W * 0.62; mh = H - 28;
          lx = W * 0.65; ly = 14; lw = W * 0.33; lh = H - 28;
        }

        // Map canvas background
        roundRect(ctx, mx, my, mw, mh, 12);
        ctx.fillStyle = '#f0fdf4'; ctx.fill();
        ctx.strokeStyle = '#86efac'; ctx.lineWidth = 2; ctx.stroke();

        ctx.save();
        roundRect(ctx, mx, my, mw, mh, 12);
        ctx.clip();

        var symAlpha = state.legendFilter === 'note' ? 0.28 : 1;
        var noteAlpha = state.legendFilter === 'symbol' ? 0.22 : 1;

        // Draw map features cleanly
        ctx.globalAlpha = symAlpha;
        // Desert patch
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath(); ctx.ellipse(mx + mw * 0.76, my + mh * 0.72, mw * 0.16, mh * 0.14, 0, 0, Math.PI * 2); ctx.fill();
        for (var di = 0; di < 18; di++) {
          ctx.fillStyle = '#d97706';
          ctx.beginPath();
          ctx.arc(mx + mw * (0.66 + (di % 6) * 0.04), my + mh * (0.65 + Math.floor(di / 6) * 0.06), 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        // River & Lake
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx + mw * 0.12, my + mh * 0.52);
        ctx.quadraticCurveTo(mx + mw * 0.42, my + mh * 0.44, mx + mw * 0.62, my + mh * 0.62);
        ctx.quadraticCurveTo(mx + mw * 0.78, my + mh * 0.72, mx + mw * 0.92, my + mh * 0.52);
        ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.ellipse(mx + mw * 0.50, my + mh * 0.58, 22, 13, 0.2, 0, Math.PI * 2); ctx.fill();

        // Railway connecting capital to city
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(mx + mw * 0.25, my + mh * 0.26);
        ctx.quadraticCurveTo(mx + mw * 0.48, my + mh * 0.22, mx + mw * 0.72, my + mh * 0.34);
        ctx.stroke();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(mx + mw * 0.25, my + mh * 0.26);
        ctx.quadraticCurveTo(mx + mw * 0.48, my + mh * 0.22, mx + mw * 0.72, my + mh * 0.34);
        ctx.stroke();
        ctx.setLineDash([]);

        // Great wall
        ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(mx + mw * 0.56, my + mh * 0.16);
        ctx.quadraticCurveTo(mx + mw * 0.68, my + mh * 0.20, mx + mw * 0.82, my + mh * 0.15);
        ctx.stroke();
        for (var wi = 0; wi < 6; wi++) {
          ctx.fillStyle = '#92400e';
          ctx.fillRect(mx + mw * (0.58 + wi * 0.042), my + mh * 0.135, 5, 6);
        }

        // Point symbols & highlights
        LEGEND_ITEMS.forEach(function (it) {
          var x = mx + mw * it.x, y = my + mh * it.y;
          var isSel = state.legendSel === it.id;

          if (isSel) {
            var pulse = 18 + Math.sin(state.t * 5) * 3;
            ctx.globalAlpha = 1;
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(x, y, pulse, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = 'rgba(250,204,21,0.22)';
            ctx.fill();
          }

          ctx.globalAlpha = symAlpha;
          if (it.id === 'capital' || it.id === 'city' || it.id === 'peak') {
            drawLegendSymbol(ctx, it.id, x, y, 1.15);
          }

          // Note (文字和数字注记)
          ctx.globalAlpha = noteAlpha;
          ctx.fillStyle = state.legendFilter === 'note' ? '#dc2626' : '#0f172a';
          ctx.font = (state.legendFilter === 'note' ? 'bold 14px ' : 'bold 13px ') + FONT;
          ctx.textAlign = 'center';
          ctx.fillText(it.note, x, y + 22);

          state.hits.push({ kind: 'legend', id: it.id, x: x, y: y, r: 24 });
        });
        ctx.globalAlpha = 1;
        ctx.restore();

        // Legend Panel
        roundRect(ctx, lx, ly, lw, lh, 12);
        ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.5; ctx.stroke();

        ctx.fillStyle = '#0369a1'; ctx.font = 'bold 14px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText('图例表（点击高亮）', lx + 12, ly + 24);

        var cols = narrow ? 2 : 1;
        var rows = Math.ceil(LEGEND_ITEMS.length / cols);
        var cellW = (lw - 16) / cols;
        var cellH = (lh - 34) / rows;
        LEGEND_ITEMS.forEach(function (it, idx) {
          var col = idx % cols, row = Math.floor(idx / cols);
          var cx = lx + 8 + col * cellW, cy = ly + 30 + row * cellH;
          var isSel = state.legendSel === it.id;
          roundRect(ctx, cx + 2, cy + 2, cellW - 4, cellH - 4, 8);
          ctx.fillStyle = isSel ? '#fef3c7' : '#f8fafc';
          ctx.fill();
          ctx.strokeStyle = isSel ? '#f59e0b' : '#e2e8f0';
          ctx.lineWidth = isSel ? 2 : 1;
          ctx.stroke();

          drawLegendSymbol(ctx, it.id, cx + 24, cy + cellH / 2, 0.9);
          ctx.fillStyle = '#1e293b'; ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(it.name, cx + 46, cy + cellH / 2);

          state.hits.push({ kind: 'legendBox', id: it.id, x: cx, y: cy, w: cellW, h: cellH });
        });
        ctx.textBaseline = 'alphabetic';
      }

      function render() {
        state.hits = [];
        ctx.clearRect(0, 0, W, H);
        if (state.step === 'scale') renderScale();
        else if (state.step === 'direction') renderDirection();
        else renderLegend();
      }

      function onPointerDown(e) {
        var rect = canvas.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        for (var i = 0; i < state.hits.length; i++) {
          var h = state.hits[i];
          if (h.kind === 'gen' && Math.hypot(x - h.x, y - h.y) <= h.r) {
            if (h.idx !== state.genTo) {
              state.genFrom = state.genTo;
              state.genTo = h.idx;
            }
            return;
          }
          if (h.kind === 'grid' && Math.hypot(x - h.x, y - h.y) <= h.r) {
            if (h.idx !== state.gridTo) {
              state.gridFrom = state.gridTo;
              state.gridTo = h.idx;
            }
            return;
          }
          if (h.kind === 'legend' && Math.hypot(x - h.x, y - h.y) <= h.r) {
            state.legendSel = h.id;
            updateCaption();
            return;
          }
          if (h.kind === 'legendBox' && x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
            state.legendSel = h.id;
            updateCaption();
            return;
          }
        }
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('resize', resize);

      var rafId = 0, lastTs = 0;
      function loop(ts) {
        var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
        lastTs = ts;
        state.t += dt;
        render();
        rafId = requestAnimationFrame(loop);
      }

      setStep(state.step);
      rafId = requestAnimationFrame(loop);

      return {
        destroy: function () {
          cancelAnimationFrame(rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          window.removeEventListener('resize', resize);
          el.innerHTML = '';
        }
      };
    }
  });
})();
