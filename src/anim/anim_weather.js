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

  var SYMBOLS = [
    { id: 'sunny', name: '晴', desc: '万里无云、阳光明媚，适合户外活动，注意防晒！' },
    { id: 'cloudy', name: '多云', desc: '天空有部分云朵，阳光时隐时现，体感舒适。' },
    { id: 'overcast', name: '阴', desc: '天空被厚厚的云层遮蔽，看不到太阳，可能要变天。' },
    { id: 'rain_s', name: '小雨', desc: '雨点细小，出门记得带把小雨伞！' },
    { id: 'rain_l', name: '暴雨', desc: '短时间降雨量极大，容易积水，尽量待在室内！' },
    { id: 'thunder', name: '雷阵雨', desc: '伴有闪电和雷声的阵雨，不要在大树下避雨！' },
    { id: 'snow', name: '大雪', desc: '雪花纷飞、地面变白，注意保暖和防滑！' },
    { id: 'fog', name: '雾', desc: '近地面悬浮大量小水滴，能见度低，出行要注意安全。' },
    { id: 'sand', name: '沙尘暴', desc: '大风卷起大量沙尘，天空发黄，关好门窗戴口罩！' },
    { id: 'wind6', name: '北风6级', desc: '风尾一长杠=2级，三长杠=6级；风尾指哪边，风从哪边来！' },
    { id: 'wind8', name: '东南风8级', desc: '风旗（小三角）=8级大风！风从东南吹向西北。' },
    { id: 'frost', name: '霜冻', desc: '地表温度降到0℃以下，农作物容易受冻害。' }
  ];

  function drawCloud(ctx, cx, cy, s, color) {
    ctx.save();
    ctx.fillStyle = color || '#ffffff';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = Math.max(1.2, s * 0.08);
    ctx.beginPath();
    ctx.arc(cx - s * 0.38, cy + s * 0.1, s * 0.34, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(cx - s * 0.05, cy - s * 0.12, s * 0.42, Math.PI, Math.PI * 2);
    ctx.arc(cx + s * 0.38, cy + s * 0.08, s * 0.32, Math.PI * 1.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawSymbolIcon(ctx, id, cx, cy, s, t) {
    ctx.save();
    if (id === 'sunny') {
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15'; ctx.fill();
      ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2; ctx.stroke();
      for (var i = 0; i < 8; i++) {
        var a = i * Math.PI / 4 + t * 0.6;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * s * 0.48, cy + Math.sin(a) * s * 0.48);
        ctx.lineTo(cx + Math.cos(a) * s * 0.68, cy + Math.sin(a) * s * 0.68);
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.stroke();
      }
    } else if (id === 'cloudy') {
      ctx.beginPath(); ctx.arc(cx + s * 0.25, cy - s * 0.2, s * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15'; ctx.fill();
      ctx.strokeStyle = '#f97316'; ctx.lineWidth = 1.5; ctx.stroke();
      drawCloud(ctx, cx - s * 0.08, cy + s * 0.12, s * 0.72, '#ffffff');
    } else if (id === 'overcast') {
      drawCloud(ctx, cx + s * 0.12, cy - s * 0.1, s * 0.65, '#cbd5e1');
      drawCloud(ctx, cx - s * 0.1, cy + s * 0.14, s * 0.72, '#94a3b8');
    } else if (id === 'rain_s' || id === 'rain_l') {
      drawCloud(ctx, cx, cy - s * 0.18, s * 0.72, id === 'rain_l' ? '#94a3b8' : '#e2e8f0');
      var cnt = id === 'rain_l' ? 4 : 2;
      ctx.strokeStyle = '#0284c7'; ctx.lineWidth = id === 'rain_l' ? 2.8 : 2.2; ctx.lineCap = 'round';
      for (var r = 0; r < cnt; r++) {
        var rx = cx - (cnt - 1) * s * 0.16 + r * s * 0.32;
        var off = ((t * 35 + r * 11) % (s * 0.35));
        ctx.beginPath();
        ctx.moveTo(rx, cy + s * 0.18 + off * 0.4);
        ctx.lineTo(rx - s * 0.08, cy + s * 0.38 + off * 0.4);
        ctx.stroke();
      }
    } else if (id === 'thunder') {
      drawCloud(ctx, cx, cy - s * 0.2, s * 0.72, '#64748b');
      var flash = Math.sin(t * 7) > -0.3;
      if (flash) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 0.05, cy + s * 0.05);
        ctx.lineTo(cx - s * 0.15, cy + s * 0.32);
        ctx.lineTo(cx + s * 0.02, cy + s * 0.32);
        ctx.lineTo(cx - s * 0.1, cy + s * 0.62);
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
      }
    } else if (id === 'snow') {
      drawCloud(ctx, cx, cy - s * 0.2, s * 0.7, '#e2e8f0');
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold ' + Math.round(s * 0.45) + 'px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (var k = -1; k <= 1; k++) {
        var sy = cy + s * 0.32 + ((t * 22 + (k + 1) * 9) % (s * 0.28));
        ctx.fillText('❄', cx + k * s * 0.28, sy);
      }
    } else if (id === 'fog') {
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (var f = -1; f <= 1; f++) {
        var shift = Math.sin(t * 2 + f) * s * 0.08;
        ctx.beginPath();
        ctx.moveTo(cx - s * 0.48 + shift, cy + f * s * 0.24);
        ctx.lineTo(cx + s * 0.48 + shift, cy + f * s * 0.24);
        ctx.stroke();
      }
    } else if (id === 'sand') {
      ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.48, cy);
      ctx.lineTo(cx + s * 0.38, cy);
      ctx.lineTo(cx + s * 0.22, cy - s * 0.14);
      ctx.moveTo(cx + s * 0.38, cy);
      ctx.lineTo(cx + s * 0.22, cy + s * 0.14);
      ctx.stroke();
      ctx.fillStyle = '#b45309';
      for (var d = 0; d < 6; d++) {
        var dx = cx - s * 0.4 + ((d * 17 + t * 32) % (s * 0.8));
        var dy = cy + ((d % 2 === 0 ? -1 : 1) * s * 0.22);
        ctx.beginPath(); ctx.arc(dx, dy, 2.3, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'wind6') {
      // North wind 6 levels: vertical shaft pointing down, 3 barbs at top pointing right
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.1, cy - s * 0.48);
      ctx.lineTo(cx - s * 0.1, cy + s * 0.48);
      for (var b = 0; b < 3; b++) {
        var by = cy - s * 0.46 + b * s * 0.18;
        ctx.moveTo(cx - s * 0.1, by);
        ctx.lineTo(cx + s * 0.34, by);
      }
      ctx.stroke();
    } else if (id === 'wind8') {
      // Southeast wind 8 levels: shaft from SE to NW, triangle flag at SE
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-Math.PI * 0.25);
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.48);
      ctx.lineTo(0, s * 0.48);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, s * 0.48);
      ctx.lineTo(s * 0.42, s * 0.34);
      ctx.lineTo(0, s * 0.16);
      ctx.closePath();
      ctx.fillStyle = '#ef4444'; ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (id === 'frost') {
      ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.42, cy - s * 0.28);
      ctx.lineTo(cx + s * 0.42, cy - s * 0.28);
      ctx.moveTo(cx, cy - s * 0.28);
      ctx.lineTo(cx, cy + s * 0.42);
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(cx, cy + s * 0.42, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  var AQI_LEVELS = [
    { max: 50, name: '优（一级）', color: '#22c55e', sky1: '#38bdf8', sky2: '#bae6fd', tip: '空气非常清新，非常适合户外运动！' },
    { max: 100, name: '良（二级）', color: '#eab308', sky1: '#60a5fa', sky2: '#dbeafe', tip: '空气质量可接受，可以正常户外活动。' },
    { max: 150, name: '轻度污染（三级）', color: '#f97316', sky1: '#94a3b8', sky2: '#e2e8f0', tip: '敏感人群（儿童、老人）应减少长时间户外剧烈运动。' },
    { max: 200, name: '中度污染（四级）', color: '#ef4444', sky1: '#9ca3af', sky2: '#d6d3d1', tip: '一般人群应适量减少户外运动，出门建议戴口罩。' },
    { max: 300, name: '重度污染（五级）', color: '#a855f7', sky1: '#78716c', sky2: '#c7b8a8', tip: '儿童应停止户外运动，关好门窗开启空气净化器。' },
    { max: 500, name: '严重污染（六级）', color: '#7f1d1d', sky1: '#57534e', sky2: '#a89078', tip: '重度雾霾预警！尽量不要外出，必须外出请戴专业防护口罩！' }
  ];

  function getAqiLevel(v) {
    for (var i = 0; i < AQI_LEVELS.length; i++) if (v <= AQI_LEVELS[i].max) return AQI_LEVELS[i];
    return AQI_LEVELS[AQI_LEVELS.length - 1];
  }

  GEO.anims.register('weather', {
    title: '天气与天气预报',
    create: function (el, opts) {
      opts = opts || {};
      el.innerHTML = '';
      var root = G.util.el('div', 'an-weather-root');
      root.style.cssText = 'font-family:' + FONT + ';color:#1e293b;user-select:none;';
      el.appendChild(root);

      var STEPS = [
        { id: 'symbols', label: '⛅ 常用天气符号' },
        { id: 'satellite', label: '🛰️ 卫星云图' },
        { id: 'air', label: '🍃 空气质量' }
      ];
      var step = STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'symbols';

      var tabBar = G.util.el('div', 'an-weather-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);
      var tabBtns = {};
      STEPS.forEach(function (s) {
        var b = G.util.el('button', 'an-weather-tab', s.label);
        b.style.cssText = 'border:none;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';';
        b.onclick = function () { setStep(s.id); };
        tabBar.appendChild(b);
        tabBtns[s.id] = b;
      });

      var cvWrap = G.util.el('div', 'an-weather-cv');
      cvWrap.style.cssText = 'border-radius:12px;overflow:hidden;background:#e8f4fd;border:1px solid #d5e6f5;';
      root.appendChild(cvWrap);
      var cv = G.util.canvas(cvWrap, 0.58, 460);

      var ctrl = G.util.el('div', 'an-weather-ctrl');
      ctrl.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:8px;padding:8px 12px;background:#f4f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrl);

      var cap = G.util.el('div', 'an-weather-cap');
      cap.style.cssText = 'margin-top:8px;padding:8px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.5;color:#334155;';
      root.appendChild(cap);

      var state = {
        symIdx: 0,
        satFocus: 'all', // 'all','land','ocean','cloud'
        satPlay: true,
        cloudDensity: 70,
        aqi: 35,
        time: 0
      };
      var cardRects = [];

      function btnStyle(active, color) {
        return 'border:none;border-radius:8px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';' +
          (active ? 'background:' + (color || '#2563eb') + ';color:#fff;' : 'background:#e2e8f0;color:#334155;');
      }

      function buildControls() {
        ctrl.innerHTML = '';
        if (step === 'symbols') {
          var prev = G.util.el('button', '', '⬅ 上一个');
          prev.style.cssText = btnStyle(false);
          prev.onclick = function () { state.symIdx = (state.symIdx + SYMBOLS.length - 1) % SYMBOLS.length; updateCaption(); };
          var next = G.util.el('button', '', '下一个 ➡');
          next.style.cssText = btnStyle(true);
          next.onclick = function () { state.symIdx = (state.symIdx + 1) % SYMBOLS.length; updateCaption(); };
          var hint = G.util.el('span', '', '直接点击画面上的任意天气符号，查看动态演示！');
          hint.style.cssText = 'color:#475569;';
          ctrl.appendChild(prev); ctrl.appendChild(next); ctrl.appendChild(hint);
        } else if (step === 'satellite') {
          var optsSat = [['all', '全部'], ['land', '🟢 绿色=陆地'], ['ocean', '🔵 蓝色=海洋'], ['cloud', '⚪ 白色=云区']];
          optsSat.forEach(function (it) {
            var b = G.util.el('button', '', it[1]);
            b.style.cssText = btnStyle(state.satFocus === it[0]);
            b.onclick = function () { state.satFocus = it[0]; buildControls(); updateCaption(); };
            ctrl.appendChild(b);
          });
          var lbl = G.util.el('span', '', '云层厚度：');
          var sl = G.util.el('input');
          sl.type = 'range'; sl.min = 10; sl.max = 100; sl.value = state.cloudDensity;
          sl.style.cssText = 'flex:1;min-width:90px;accent-color:#2563eb;';
          sl.oninput = function () { state.cloudDensity = Number(sl.value); };
          ctrl.appendChild(lbl); ctrl.appendChild(sl);
        } else {
          var lblA = G.util.el('span', '', '拖动调节空气质量指数 (AQI)：');
          var slA = G.util.el('input');
          slA.type = 'range'; slA.min = 10; slA.max = 340; slA.value = state.aqi;
          slA.style.cssText = 'flex:1;min-width:120px;accent-color:#16a34a;';
          var valA = G.util.el('span', '', 'AQI: ' + state.aqi);
          valA.style.cssText = 'font-weight:700;min-width:72px;';
          slA.oninput = function () { state.aqi = Number(slA.value); valA.textContent = 'AQI: ' + state.aqi; updateCaption(); };
          ctrl.appendChild(lblA); ctrl.appendChild(slA); ctrl.appendChild(valA);
        }
      }

      function updateCaption() {
        if (step === 'symbols') {
          var s = SYMBOLS[state.symIdx];
          cap.textContent = '【' + s.name + '】' + s.desc;
        } else if (step === 'satellite') {
          if (state.satFocus === 'land') cap.textContent = '卫星云图上的绿色代表陆地，说明这里天空晴朗、没有厚云遮挡。';
          else if (state.satFocus === 'ocean') cap.textContent = '卫星云图上的蓝色代表海洋。';
          else if (state.satFocus === 'cloud') cap.textContent = '卫星云图上的白色代表云区：颜色越白，表示云层越厚，云层厚的地方一般是阴雨区！';
          else cap.textContent = '卫星云图口诀：绿色表示陆地，蓝色表示海洋，白色表示云区（越白越厚，越容易下雨）。';
        } else {
          var lv = getAqiLevel(state.aqi);
          cap.textContent = '空气质量指数 ' + state.aqi + ' → ' + lv.name + '：' + lv.tip + '（指数越小，空气越清新！）';
        }
      }

      function setStep(s) {
        step = s;
        STEPS.forEach(function (it) {
          var b = tabBtns[it.id];
          b.style.background = it.id === step ? '#2563eb' : '#e2e8f0';
          b.style.color = it.id === step ? '#fff' : '#334155';
        });
        buildControls();
        updateCaption();
      }

      function onPointerDown(e) {
        if (step !== 'symbols') return;
        var rect = cv.canvas.getBoundingClientRect();
        var x = e.clientX - rect.left, y = e.clientY - rect.top;
        for (var i = 0; i < cardRects.length; i++) {
          var r = cardRects[i];
          if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
            state.symIdx = i;
            updateCaption();
            break;
          }
        }
      }
      cv.canvas.addEventListener('pointerdown', onPointerDown);

      function drawSymbols(ctx, w, h) {
        ctx.fillStyle = '#f0f7ff'; ctx.fillRect(0, 0, w, h);
        var narrow = w < 520;
        var cols = narrow ? 3 : 4;
        var rows = Math.ceil(SYMBOLS.length / cols);
        var topH = narrow ? 78 : 84;
        var pad = 10;

        // Top preview banner
        rrect(ctx, pad, pad, w - pad * 2, topH - pad, 12);
        ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.strokeStyle = '#bfdbfe'; ctx.lineWidth = 1.5; ctx.stroke();

        var cur = SYMBOLS[state.symIdx];
        drawSymbolIcon(ctx, cur.id, pad + 42, pad + (topH - pad) / 2, 28, state.time);
        ctx.fillStyle = '#1e3a8a';
        ctx.font = 'bold 16px ' + FONT;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText('当前播报：' + cur.name, pad + 82, pad + (topH - pad) * 0.36);
        ctx.fillStyle = '#475569';
        ctx.font = '13px ' + FONT;
        var shortDesc = cur.desc.length > (narrow ? 18 : 34) ? cur.desc.slice(0, narrow ? 18 : 34) + '…' : cur.desc;
        ctx.fillText(shortDesc, pad + 82, pad + (topH - pad) * 0.72);

        // Grid of 12 symbols
        var gx0 = pad, gy0 = topH + 6;
        var gw = (w - pad * 2 - (cols - 1) * 8) / cols;
        var gh = (h - gy0 - pad - (rows - 1) * 8) / rows;
        cardRects = [];
        for (var i = 0; i < SYMBOLS.length; i++) {
          var col = i % cols, row = Math.floor(i / cols);
          var x = gx0 + col * (gw + 8), y = gy0 + row * (gh + 8);
          cardRects.push({ x: x, y: y, w: gw, h: gh });
          var sel = i === state.symIdx;
          rrect(ctx, x, y, gw, gh, 10);
          ctx.fillStyle = sel ? '#dbeafe' : '#ffffff';
          ctx.fill();
          ctx.strokeStyle = sel ? '#2563eb' : '#cbd5e1';
          ctx.lineWidth = sel ? 2.4 : 1;
          ctx.stroke();

          var iconS = Math.min(gw * 0.24, gh * 0.32, 24);
          drawSymbolIcon(ctx, SYMBOLS[i].id, x + gw * 0.5, y + gh * 0.38, iconS, sel ? state.time : 0);
          ctx.fillStyle = sel ? '#1d4ed8' : '#334155';
          ctx.font = 'bold 13px ' + FONT;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(SYMBOLS[i].name, x + gw * 0.5, y + gh * 0.80);
        }
      }

      function drawSatellite(ctx, w, h) {
        // Deep satellite ocean blue
        ctx.fillStyle = state.satFocus === 'ocean' ? '#1d6ec2' : '#1b5fa8';
        ctx.fillRect(0, 0, w, h);

        var fit = G.geo.fitFlat('world', { x: 8, y: 34, w: w - 16, h: h - 42 }, [68, 4, 142, 56]);
        var landCol = state.satFocus === 'land' ? '#4ade80' : '#439655';
        G.geo.drawFlat(ctx, 'world', fit, { land: landCol, border: 'rgba(255,255,255,0.28)', borderWidth: 0.7 });

        // Drifting white clouds
        var dens = state.cloudDensity / 100;
        var drift = (state.time * 8) % 60;
        var clouds = [
          { lon: 112, lat: 30, rx: 14, ry: 5.5, alpha: 0.92 },
          { lon: 120, lat: 24, rx: 11, ry: 4.5, alpha: 0.85 },
          { lon: 102, lat: 26, rx: 9, ry: 4, alpha: 0.78 },
          { lon: 126, lat: 42, rx: 12, ry: 4.5, alpha: 0.80 }
        ];
        ctx.save();
        clouds.forEach(function (c, idx) {
          var p = fit.project(c.lon + drift * 0.08, c.lat);
          var rx = c.rx * fit.scale * 0.017 * (0.5 + dens * 0.7);
          var ry = c.ry * fit.scale * 0.017 * (0.5 + dens * 0.7);
          var g = ctx.createRadialGradient(p[0], p[1], rx * 0.1, p[0], p[1], Math.max(rx, ry, 18));
          var a = Math.min(1, c.alpha * dens * (state.satFocus === 'cloud' ? 1.15 : 1));
          g.addColorStop(0, 'rgba(255,255,255,' + a + ')');
          g.addColorStop(0.65, 'rgba(240,248,255,' + (a * 0.75) + ')');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(p[0], p[1], Math.max(24, rx), Math.max(14, ry), -0.25, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();

        // Callout pills
        var pLand = fit.project(92, 41);
        var pOcean = fit.project(130, 16);
        var pCloud = fit.project(113, 30);
        pill(ctx, '🟢 绿色：陆地（晴朗）', G.util.clamp(pLand[0], 82, w - 82), G.util.clamp(pLand[1], 52, h - 24), state.satFocus === 'land' ? '#dcfce7' : 'rgba(255,255,255,0.92)', '#15803d', 13);
        pill(ctx, '🔵 蓝色：海洋', G.util.clamp(pOcean[0], 68, w - 68), G.util.clamp(pOcean[1], 52, h - 24), state.satFocus === 'ocean' ? '#dbeafe' : 'rgba(255,255,255,0.92)', '#1d4ed8', 13);
        pill(ctx, '⚪ 白色：云区（阴雨）', G.util.clamp(pCloud[0], 82, w - 82), G.util.clamp(pCloud[1], 52, h - 24), state.satFocus === 'cloud' ? '#fef3c7' : 'rgba(255,255,255,0.95)', '#334155', 13);
        pill(ctx, '🛰️ 卫星云图判读', w * 0.5, 18, '#ffffff', '#1e3a8a', 13);
      }

      function drawAir(ctx, w, h) {
        var lv = getAqiLevel(state.aqi);
        var sky = ctx.createLinearGradient(0, 0, 0, h * 0.75);
        sky.addColorStop(0, lv.sky1); sky.addColorStop(1, lv.sky2);
        ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

        // Sun (fades with pollution)
        var vis = Math.max(0.15, 1 - state.aqi / 350);
        ctx.save();
        ctx.globalAlpha = vis;
        ctx.beginPath(); ctx.arc(w * 0.16, h * 0.22, 26, 0, Math.PI * 2);
        ctx.fillStyle = '#fde047'; ctx.fill();
        ctx.restore();

        // City skyline
        var baseY = h * 0.74;
        ctx.fillStyle = '#86efac';
        ctx.fillRect(0, baseY, w, h - baseY);
        var blds = [[0.08, 60, 40], [0.16, 95, 44], [0.26, 70, 38], [0.68, 85, 42], [0.78, 110, 48], [0.89, 65, 38]];
        blds.forEach(function (b) {
          var bx = w * b[0], bh = Math.min(b[1], h * 0.34), bw = Math.min(b[2], w * 0.11);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(bx, baseY - bh, bw, bh);
          ctx.fillStyle = '#fef08a';
          for (var wy = baseY - bh + 8; wy < baseY - 12; wy += 16) {
            ctx.fillRect(bx + 6, wy, 7, 8);
            if (bw > 28) ctx.fillRect(bx + bw - 13, wy, 7, 8);
          }
        });

        // Haze particles when AQI > 100
        if (state.aqi > 80) {
          var hazy = Math.min(0.65, (state.aqi - 80) / 360);
          ctx.fillStyle = 'rgba(130, 115, 95,' + hazy + ')';
          ctx.fillRect(0, 0, w, h);
        }

        // Center AQI gauge card
        var cx = w * 0.5, cy = h * 0.44;
        var cardW = Math.min(250, w * 0.62), cardH = 128;
        rrect(ctx, cx - cardW / 2, cy - cardH / 2, cardW, cardH, 16);
        ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.fill();
        ctx.strokeStyle = lv.color; ctx.lineWidth = 3.5; ctx.stroke();

        ctx.fillStyle = lv.color;
        ctx.font = 'bold 34px ' + FONT;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(state.aqi), cx, cy - 22);

        pill(ctx, lv.name, cx, cy + 16, lv.color, '#ffffff', 14);
        ctx.fillStyle = '#475569';
        ctx.font = '13px ' + FONT;
        ctx.fillText('指数越小，空气越清新', cx, cy + 44);

        // Bottom color bar scale
        var barX = w * 0.08, barW = w * 0.84, barY = h * 0.84, barH = 16;
        var segs = ['#22c55e', '#eab308', '#f97316', '#ef4444', '#a855f7', '#7f1d1d'];
        var names = ['优', '良', '轻度', '中度', '重度', '严重'];
        var sw = barW / segs.length;
        for (var i = 0; i < segs.length; i++) {
          ctx.fillStyle = segs[i];
          ctx.fillRect(barX + i * sw, barY, sw, barH);
          ctx.fillStyle = '#1e293b';
          ctx.font = 'bold 13px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText(names[i], barX + (i + 0.5) * sw, barY + barH + 14);
        }
        // Marker pointer
        var px = barX + G.util.clamp(state.aqi / 350, 0, 1) * barW;
        ctx.beginPath();
        ctx.moveTo(px, barY - 2);
        ctx.lineTo(px - 7, barY - 12);
        ctx.lineTo(px + 7, barY - 12);
        ctx.closePath();
        ctx.fillStyle = '#1e293b'; ctx.fill();

        pill(ctx, '🍃 空气质量指数 (AQI) 分级', w * 0.5, 20, '#ffffff', '#1e3a8a', 14);
      }

      function render() {
        var ctx = cv.ctx, w = cv.w, h = cv.h;
        ctx.clearRect(0, 0, w, h);
        if (step === 'symbols') drawSymbols(ctx, w, h);
        else if (step === 'satellite') drawSatellite(ctx, w, h);
        else drawAir(ctx, w, h);
      }

      function onResize() {
        var w = cvWrap.clientWidth || 600;
        var aspect = w < 500 ? 0.88 : 0.58;
        var h = Math.max(300, Math.min(w * aspect, 470));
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
        state.time += dt;
        render();
      }

      setStep(step);
      onResize();
      raf = requestAnimationFrame(loop);

      return {
        destroy: function () {
          cancelAnimationFrame(raf);
          window.removeEventListener('resize', onResize);
          cv.canvas.removeEventListener('pointerdown', onPointerDown);
        }
      };
    }
  });
})();
