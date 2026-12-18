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

  // Hourly temps (0..24h): min ~16C at 6h (sunrise), max ~30C at 14h
  var DAY_T = [20, 19, 18.2, 17.5, 16.8, 16.2, 16.0, 17.8, 20.5, 23.2, 25.8, 27.8, 29.0, 29.7, 30.0, 29.5, 28.4, 26.8, 25.0, 23.6, 22.5, 21.6, 20.9, 20.3, 20.0];

  var YEAR_DATA = {
    n_land: { name: '北半球陆地（如北京）', color: '#ef4444', vals: [-4, -1, 6, 14, 20, 25, 27, 25.5, 20, 13, 4.5, -2], hi: 6, lo: 0, note: '北半球陆地：7月气温最高，1月气温最低！' },
    n_sea: { name: '北半球海洋', color: '#0284c7', vals: [10, 9.5, 11, 13.5, 16.5, 20, 23, 24, 22, 18.5, 14.5, 11.5], hi: 7, lo: 1, note: '北半球海洋：受海水比热容影响，8月最高，2月最低，年较差比陆地小！' },
    s_land: { name: '南半球陆地（如悉尼）', color: '#16a34a', vals: [25, 24.5, 22.5, 19, 15.5, 12.5, 11.5, 13, 16, 19, 21.5, 24], hi: 0, lo: 6, note: '南半球季节与北半球相反：1月气温最高，7月气温最低！' }
  };

  GEO.anims.register('temperature', {
    title: '气温的变化与分布',
    create: function (el, opts) {
      opts = opts || {};
      el.innerHTML = '';
      var root = G.util.el('div', 'an-temp-root');
      root.style.cssText = 'font-family:' + FONT + ';color:#1e293b;user-select:none;';
      el.appendChild(root);

      var STEPS = [
        { id: 'day', label: '☀️ 气温日变化' },
        { id: 'year', label: '📅 气温年变化' },
        { id: 'isotherm', label: '〰️ 等温线判读' },
        { id: 'factors', label: '🏔️ 影响气温的因素' }
      ];
      var step = STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'day';

      var tabBar = G.util.el('div', 'an-temp-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);
      var tabBtns = {};
      STEPS.forEach(function (s) {
        var b = G.util.el('button', 'an-temp-tab', s.label);
        b.style.cssText = 'border:none;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';';
        b.onclick = function () { setStep(s.id); };
        tabBar.appendChild(b);
        tabBtns[s.id] = b;
      });

      var cvWrap = G.util.el('div', 'an-temp-cv');
      cvWrap.style.cssText = 'border-radius:12px;overflow:hidden;background:#f8fafc;border:1px solid #d5e6f5;';
      root.appendChild(cvWrap);
      var cv = G.util.canvas(cvWrap, 0.58, 460);

      var ctrl = G.util.el('div', 'an-temp-ctrl');
      ctrl.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:8px;padding:8px 12px;background:#f4f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrl);

      var cap = G.util.el('div', 'an-temp-cap');
      cap.style.cssText = 'margin-top:8px;padding:8px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.5;color:#334155;';
      root.appendChild(cap);

      var state = {
        dayHour: 14,
        yearMonth: 12, // 1..12
        yearKey: 'n_land',
        playing: false,
        isoMode: 'density', // 'density' | 'center'
        factorMode: 'altitude', // 'altitude' | 'latitude' | 'landsea'
        altitude: 2000, // 0..4000m
        latDeg: 30, // 0..90
        landSeaSeason: 'summer'
      };
      var sliderEl = null, playBtnEl = null, valEl = null;

      function btnStyle(active, color) {
        return 'border:none;border-radius:8px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';' +
          (active ? 'background:' + (color || '#2563eb') + ';color:#fff;' : 'background:#e2e8f0;color:#334155;');
      }

      function buildControls() {
        ctrl.innerHTML = '';
        sliderEl = null; playBtnEl = null; valEl = null;
        if (step === 'day') {
          playBtnEl = G.util.el('button', '', state.playing ? '⏸ 暂停' : '▶ 逐时绘制');
          playBtnEl.style.cssText = btnStyle(true);
          playBtnEl.onclick = function () {
            state.playing = !state.playing;
            if (state.playing && state.dayHour >= 24) state.dayHour = 0;
            playBtnEl.textContent = state.playing ? '⏸ 暂停' : '▶ 逐时绘制';
          };
          var l = G.util.el('span', '', '时间：');
          sliderEl = G.util.el('input');
          sliderEl.type = 'range'; sliderEl.min = 0; sliderEl.max = 24; sliderEl.step = 0.5; sliderEl.value = state.dayHour;
          sliderEl.style.cssText = 'flex:1;min-width:110px;accent-color:#ef4444;';
          valEl = G.util.el('span', '', Math.floor(state.dayHour) + '时');
          valEl.style.cssText = 'font-weight:700;color:#dc2626;min-width:48px;';
          sliderEl.oninput = function () { state.dayHour = Number(sliderEl.value); state.playing = false; playBtnEl.textContent = '▶ 逐时绘制'; valEl.textContent = Math.floor(state.dayHour) + '时'; };
          ctrl.appendChild(playBtnEl); ctrl.appendChild(l); ctrl.appendChild(sliderEl); ctrl.appendChild(valEl);
        } else if (step === 'year') {
          [['n_land', '北半球陆地'], ['n_sea', '北半球海洋'], ['s_land', '南半球陆地']].forEach(function (it) {
            var b = G.util.el('button', '', it[1]);
            b.style.cssText = btnStyle(state.yearKey === it[0]);
            b.onclick = function () { state.yearKey = it[0]; state.yearMonth = 12; buildControls(); updateCaption(); };
            ctrl.appendChild(b);
          });
          playBtnEl = G.util.el('button', '', state.playing ? '⏸ 暂停' : '▶ 逐月绘制');
          playBtnEl.style.cssText = btnStyle(false);
          playBtnEl.onclick = function () {
            state.playing = !state.playing;
            if (state.playing && state.yearMonth >= 12) state.yearMonth = 1;
            playBtnEl.textContent = state.playing ? '⏸ 暂停' : '▶ 逐月绘制';
          };
          sliderEl = G.util.el('input');
          sliderEl.type = 'range'; sliderEl.min = 1; sliderEl.max = 12; sliderEl.value = state.yearMonth;
          sliderEl.style.cssText = 'flex:1;min-width:90px;accent-color:#2563eb;';
          sliderEl.oninput = function () { state.yearMonth = Number(sliderEl.value); state.playing = false; playBtnEl.textContent = '▶ 逐月绘制'; };
          ctrl.appendChild(playBtnEl); ctrl.appendChild(sliderEl);
        } else if (step === 'isotherm') {
          var b1 = G.util.el('button', '', '📏 等温线疏密（温差大小）');
          b1.style.cssText = btnStyle(state.isoMode === 'density');
          b1.onclick = function () { state.isoMode = 'density'; buildControls(); updateCaption(); };
          var b2 = G.util.el('button', '', '🎯 闭合等温线（高/低温中心）');
          b2.style.cssText = btnStyle(state.isoMode === 'center');
          b2.onclick = function () { state.isoMode = 'center'; buildControls(); updateCaption(); };
          ctrl.appendChild(b1); ctrl.appendChild(b2);
        } else {
          [['altitude', '⛰️ 地形海拔'], ['latitude', '🌍 纬度位置'], ['landsea', '🏖️ 海陆分布']].forEach(function (it) {
            var b = G.util.el('button', '', it[1]);
            b.style.cssText = btnStyle(state.factorMode === it[0]);
            b.onclick = function () { state.factorMode = it[0]; buildControls(); updateCaption(); };
            ctrl.appendChild(b);
          });
          if (state.factorMode === 'altitude') {
            var la = G.util.el('span', '', '海拔：');
            sliderEl = G.util.el('input');
            sliderEl.type = 'range'; sliderEl.min = 0; sliderEl.max = 4000; sliderEl.step = 100; sliderEl.value = state.altitude;
            sliderEl.style.cssText = 'flex:1;min-width:100px;accent-color:#2563eb;';
            valEl = G.util.el('span', '', state.altitude + '米');
            valEl.style.cssText = 'font-weight:700;min-width:58px;';
            sliderEl.oninput = function () { state.altitude = Number(sliderEl.value); valEl.textContent = state.altitude + '米'; updateCaption(); };
            ctrl.appendChild(la); ctrl.appendChild(sliderEl); ctrl.appendChild(valEl);
          } else if (state.factorMode === 'latitude') {
            var ll = G.util.el('span', '', '纬度：');
            sliderEl = G.util.el('input');
            sliderEl.type = 'range'; sliderEl.min = 0; sliderEl.max = 90; sliderEl.value = state.latDeg;
            sliderEl.style.cssText = 'flex:1;min-width:100px;accent-color:#f97316;';
            valEl = G.util.el('span', '', state.latDeg + '°N');
            valEl.style.cssText = 'font-weight:700;min-width:46px;';
            sliderEl.oninput = function () { state.latDeg = Number(sliderEl.value); valEl.textContent = state.latDeg + '°N'; updateCaption(); };
            ctrl.appendChild(ll); ctrl.appendChild(sliderEl); ctrl.appendChild(valEl);
          } else {
            var bs = G.util.el('button', '', '☀️ 夏季');
            bs.style.cssText = btnStyle(state.landSeaSeason === 'summer', '#ea580c');
            bs.onclick = function () { state.landSeaSeason = 'summer'; buildControls(); updateCaption(); };
            var bw = G.util.el('button', '', '❄️ 冬季');
            bw.style.cssText = btnStyle(state.landSeaSeason === 'winter', '#0284c7');
            bw.onclick = function () { state.landSeaSeason = 'winter'; buildControls(); updateCaption(); };
            ctrl.appendChild(bs); ctrl.appendChild(bw);
          }
        }
      }

      function updateCaption() {
        if (step === 'day') {
          cap.textContent = '一天中，最高气温出现在午后2时（14时）左右，最低气温出现在日出前后！气温日较差 = 最高气温 − 最低气温（本例 30℃ − 16℃ = 14℃）。';
        } else if (step === 'year') {
          var d = YEAR_DATA[state.yearKey];
          var maxV = Math.max.apply(null, d.vals), minV = Math.min.apply(null, d.vals);
          cap.textContent = d.note + ' 气温年较差 = ' + maxV + ' − (' + minV + ') = ' + (maxV - minV).toFixed(1) + '℃。';
        } else if (step === 'isotherm') {
          cap.textContent = state.isoMode === 'density'
            ? '等温线判读：等温线越密集，说明气温差别越大；等温线越稀疏，说明气温差别越小！'
            : '闭合等温线：中心气温比四周低是“低温中心”（如山地高原），中心比四周高是“高温中心”（如盆地）！';
        } else {
          if (state.factorMode === 'altitude') {
            var tVal = (26 - (state.altitude / 100) * 0.6).toFixed(1);
            cap.textContent = '海拔每升高 100 米，气温约下降 0.6℃！山脚 0 米为 26℃，当前 ' + state.altitude + ' 米处约 ' + tVal + '℃。';
          } else if (state.factorMode === 'latitude') {
            var lt = Math.round(28 - state.latDeg * 0.48);
            cap.textContent = '纬度越高，太阳光斜射越厉害，气温越低！大致规律：低纬度气温高，高纬度气温低（当前 ' + state.latDeg + '°N 约 ' + lt + '℃）。';
          } else {
            cap.textContent = state.landSeaSeason === 'summer'
              ? '同纬度地区，夏季陆地升温快、气温高，海洋升温慢、气温低！'
              : '同纬度地区，冬季陆地降温快、气温低，海洋降温慢、气温高！';
          }
        }
      }

      function setStep(s) {
        step = s;
        state.playing = false;
        STEPS.forEach(function (it) {
          var b = tabBtns[it.id];
          b.style.background = it.id === step ? '#2563eb' : '#e2e8f0';
          b.style.color = it.id === step ? '#fff' : '#334155';
        });
        buildControls();
        updateCaption();
      }

      function drawDay(ctx, w, h) {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, w, h);
        var padL = 52, padR = 24, padT = 56, padB = 40;
        var gw = w - padL - padR, gh = h - padT - padB;

        // Sky strip showing night/day
        var gSky = ctx.createLinearGradient(padL, 0, padL + gw, 0);
        gSky.addColorStop(0, '#1e293b');
        gSky.addColorStop(0.24, '#334155');
        gSky.addColorStop(0.30, '#fde68a');
        gSky.addColorStop(0.55, '#7dd3fc');
        gSky.addColorStop(0.76, '#fdba74');
        gSky.addColorStop(0.84, '#334155');
        gSky.addColorStop(1, '#1e293b');
        ctx.fillStyle = gSky;
        rrect(ctx, padL, padT - 22, gw, 16, 6);
        ctx.fill();

        // Grid & axes
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
        ctx.font = '13px ' + FONT; ctx.fillStyle = '#475569';
        for (var tv = 15; tv <= 35; tv += 5) {
          var yy = padT + gh - ((tv - 12) / 23) * gh;
          ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + gw, yy); ctx.stroke();
          ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
          ctx.fillText(tv + '℃', padL - 6, yy);
        }
        for (var hr = 0; hr <= 24; hr += 4) {
          var xx = padL + (hr / 24) * gw;
          ctx.beginPath(); ctx.moveTo(xx, padT); ctx.lineTo(xx, padT + gh); ctx.stroke();
          ctx.textAlign = 'center'; ctx.textBaseline = 'top';
          ctx.fillText(hr + '时', xx, padT + gh + 8);
        }

        // Curve up to state.dayHour
        var maxIdx = Math.floor(state.dayHour);
        var frac = state.dayHour - maxIdx;
        function pt(i) {
          var x = padL + (i / 24) * gw;
          var y = padT + gh - ((DAY_T[i] - 12) / 23) * gh;
          return [x, y];
        }
        ctx.beginPath();
        for (var i = 0; i <= maxIdx; i++) {
          var p = pt(i);
          if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
        }
        var curP = pt(Math.min(24, maxIdx));
        if (frac > 0 && maxIdx < 24) {
          var nP = pt(maxIdx + 1);
          curP = [G.util.lerp(curP[0], nP[0], frac), G.util.lerp(curP[1], nP[1], frac)];
          ctx.lineTo(curP[0], curP[1]);
        }
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();

        // Highlight min (6h) and max (14h) once passed
        if (state.dayHour >= 6) {
          var pMin = pt(6);
          ctx.beginPath(); ctx.arc(pMin[0], pMin[1], 6, 0, Math.PI * 2);
          ctx.fillStyle = '#0284c7'; ctx.fill();
          pill(ctx, '最低 16℃（日出前后）', Math.max(padL + 74, pMin[0]), pMin[1] + 22, '#e0f2fe', '#0369a1', 13);
        }
        if (state.dayHour >= 14) {
          var pMax = pt(14);
          ctx.beginPath(); ctx.arc(pMax[0], pMax[1], 6, 0, Math.PI * 2);
          ctx.fillStyle = '#dc2626'; ctx.fill();
          pill(ctx, '最高 30℃（14时）', Math.min(w - 76, pMax[0]), pMax[1] - 20, '#fee2e2', '#b91c1c', 13);
        }

        // Current moving dot
        ctx.beginPath(); ctx.arc(curP[0], curP[1], 7, 0, Math.PI * 2);
        ctx.fillStyle = '#facc15'; ctx.fill();
        ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.5; ctx.stroke();

        pill(ctx, '某地气温日变化曲线（0时 ~ 24时）', w * 0.5, 18, '#ffffff', '#1e3a8a', 13);
      }

      function drawYear(ctx, w, h) {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, w, h);
        var d = YEAR_DATA[state.yearKey];
        var padL = 52, padR = 24, padT = 44, padB = 40;
        var gw = w - padL - padR, gh = h - padT - padB;

        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
        ctx.font = '13px ' + FONT; ctx.fillStyle = '#475569';
        for (var tv = -10; tv <= 30; tv += 10) {
          var yy = padT + gh - ((tv + 10) / 42) * gh;
          ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + gw, yy); ctx.stroke();
          ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
          ctx.fillText(tv + '℃', padL - 6, yy);
        }
        for (var m = 0; m < 12; m++) {
          var xx = padL + (m / 11) * gw;
          ctx.beginPath(); ctx.moveTo(xx, padT); ctx.lineTo(xx, padT + gh); ctx.stroke();
          ctx.textAlign = 'center'; ctx.textBaseline = 'top';
          ctx.fillText((m + 1) + '月', xx, padT + gh + 8);
        }

        function pt(i) {
          return [padL + (i / 11) * gw, padT + gh - ((d.vals[i] + 10) / 42) * gh];
        }
        ctx.beginPath();
        for (var i = 0; i < state.yearMonth; i++) {
          var p = pt(i);
          if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
        }
        ctx.strokeStyle = d.color; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();

        for (var j = 0; j < state.yearMonth; j++) {
          var q = pt(j);
          ctx.beginPath(); ctx.arc(q[0], q[1], 5, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff'; ctx.fill();
          ctx.strokeStyle = d.color; ctx.lineWidth = 2.5; ctx.stroke();
        }
        if (state.yearMonth > d.hi) {
          var ph = pt(d.hi);
          pill(ctx, '最高 ' + (d.hi + 1) + '月 ' + d.vals[d.hi] + '℃', G.util.clamp(ph[0], 78, w - 78), ph[1] - 20, '#fee2e2', '#b91c1c', 13);
        }
        if (state.yearMonth > d.lo) {
          var pl = pt(d.lo);
          pill(ctx, '最低 ' + (d.lo + 1) + '月 ' + d.vals[d.lo] + '℃', G.util.clamp(pl[0], 78, w - 78), pl[1] + 22, '#e0f2fe', '#0369a1', 13);
        }

        pill(ctx, '气温年变化曲线：' + d.name, w * 0.5, 18, '#ffffff', '#1e3a8a', 13);
      }

      function drawIsotherm(ctx, w, h) {
        // Soft thermal background
        var bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#dbeafe'); bg.addColorStop(0.5, '#fef9c3'); bg.addColorStop(1, '#fecaca');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

        if (state.isoMode === 'density') {
          // Left half: dense isotherms; Right half: sparse isotherms
          var temps = [4, 8, 12, 16, 20, 24];
          temps.forEach(function (t, i) {
            var yLeft = h * 0.28 + i * (h * 0.065);
            var yRight = h * 0.16 + i * (h * 0.13);
            ctx.beginPath();
            ctx.moveTo(w * 0.06, yLeft);
            ctx.bezierCurveTo(w * 0.42, yLeft, w * 0.52, yRight, w * 0.94, yRight);
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.4; ctx.stroke();

            ctx.font = 'bold 13px ' + FONT; ctx.fillStyle = '#991b1b';
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillText(t + '℃', w * 0.07, yLeft - 9);
            ctx.textAlign = 'right';
            ctx.fillText(t + '℃', w * 0.93, yRight - 9);
          });
          // Highlight boxes
          rrect(ctx, w * 0.14, h * 0.24, w * 0.24, h * 0.44, 12);
          ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]);
          pill(ctx, '等温线密集 → 温差大', w * 0.26, h * 0.78, '#dbeafe', '#1d4ed8', 13);

          rrect(ctx, w * 0.62, h * 0.14, w * 0.24, h * 0.66, 12);
          ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]);
          pill(ctx, '等温线稀疏 → 温差小', w * 0.74, h * 0.86, '#dcfce7', '#15803d', 13);
        } else {
          // Left: Low temp center (mountain), Right: High temp center (basin)
          var lcx = w * 0.28, rcx = w * 0.72, cy = h * 0.52;
          var rads = [Math.min(w * 0.2, h * 0.34), Math.min(w * 0.14, h * 0.23), Math.min(w * 0.08, h * 0.12)];
          var lowT = ['16℃', '12℃', '8℃'], hiT = ['16℃', '20℃', '24℃'];
          var lowC = ['#fef3c7', '#bae6fd', '#60a5fa'];
          var hiC = ['#fef3c7', '#fdba74', '#f87171'];
          for (var i = 0; i < 3; i++) {
            ctx.beginPath(); ctx.ellipse(lcx, cy, rads[i] * 1.1, rads[i] * 0.85, 0, 0, Math.PI * 2);
            ctx.fillStyle = lowC[i]; ctx.fill();
            ctx.strokeStyle = '#1d4ed8'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#1e3a8a'; ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'center';
            ctx.fillText(lowT[i], lcx, cy - rads[i] * 0.85 + 14);

            ctx.beginPath(); ctx.ellipse(rcx, cy, rads[i] * 1.1, rads[i] * 0.85, 0, 0, Math.PI * 2);
            ctx.fillStyle = hiC[i]; ctx.fill();
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#991b1b';
            ctx.fillText(hiT[i], rcx, cy - rads[i] * 0.85 + 14);
          }
          pill(ctx, '❄️ 低温中心（如山地）', lcx, h * 0.88, '#dbeafe', '#1d4ed8', 13);
          pill(ctx, '🔥 高温中心（如盆地）', rcx, h * 0.88, '#fee2e2', '#b91c1c', 13);
        }
        pill(ctx, '等温线分布图判读规律', w * 0.5, 18, '#ffffff', '#1e3a8a', 13);
      }

      function drawFactors(ctx, w, h) {
        if (state.factorMode === 'altitude') {
          var sky = ctx.createLinearGradient(0, 0, 0, h);
          sky.addColorStop(0, '#7dd3fc'); sky.addColorStop(1, '#e0f2fe');
          ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

          // Mountain
          var baseY = h * 0.84, peakY = h * 0.16;
          ctx.beginPath();
          ctx.moveTo(w * 0.05, baseY);
          ctx.lineTo(w * 0.45, peakY);
          ctx.lineTo(w * 0.85, baseY);
          ctx.closePath();
          var mg = ctx.createLinearGradient(0, peakY, 0, baseY);
          mg.addColorStop(0, '#94a3b8'); mg.addColorStop(0.35, '#86efac'); mg.addColorStop(1, '#22c55e');
          ctx.fillStyle = mg; ctx.fill();
          ctx.strokeStyle = '#475569'; ctx.lineWidth = 2; ctx.stroke();

          // Snow cap
          ctx.beginPath();
          ctx.moveTo(w * 0.45, peakY);
          ctx.lineTo(w * 0.37, peakY + (baseY - peakY) * 0.22);
          ctx.lineTo(w * 0.45, peakY + (baseY - peakY) * 0.17);
          ctx.lineTo(w * 0.53, peakY + (baseY - peakY) * 0.22);
          ctx.closePath();
          ctx.fillStyle = '#ffffff'; ctx.fill();

          // Ground
          ctx.fillStyle = '#4ade80'; ctx.fillRect(0, baseY, w, h - baseY);

          // Altitude lines
          ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2;
          for (var al = 0; al <= 4000; al += 1000) {
            var ay = baseY - (al / 4000) * (baseY - peakY);
            ctx.beginPath(); ctx.moveTo(w * 0.05, ay); ctx.lineTo(w * 0.88, ay); ctx.stroke();
            ctx.fillStyle = '#334155'; ctx.font = '13px ' + FONT; ctx.textAlign = 'right';
            ctx.fillText(al + 'm', w * 0.96, ay + 4);
          }
          ctx.setLineDash([]);

          // Hiker marker on slope
          var frac = state.altitude / 4000;
          var hx = G.util.lerp(w * 0.12, w * 0.45, frac);
          var hy = G.util.lerp(baseY, peakY, frac);
          ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2);
          ctx.fillStyle = '#ef4444'; ctx.fill();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();

          var temp = (26 - (state.altitude / 100) * 0.6).toFixed(1);
          pill(ctx, '🌡️ ' + temp + '℃（' + state.altitude + '米）', G.util.clamp(hx + 76, 84, w - 84), Math.max(48, hy - 14), '#ffffff', '#dc2626', 14);
          pill(ctx, '山脚 0米：26.0℃', w * 0.22, baseY + 18, '#dcfce7', '#15803d', 13);
          pill(ctx, '海拔每升高100米，气温约降0.6℃', w * 0.5, 20, '#ffffff', '#1e3a8a', 13);
        } else if (state.factorMode === 'latitude') {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
          // Earth arc on right, sun rays from left
          var r = Math.min(w * 0.48, h * 0.72);
          var cx = w * 0.78, cy = h * 0.86;
          ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, Math.PI * 1.5);
          ctx.lineTo(cx, cy); ctx.closePath();
          var eg = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 10, cx, cy, r);
          eg.addColorStop(0, '#60a5fa'); eg.addColorStop(1, '#1d4ed8');
          ctx.fillStyle = eg; ctx.fill();
          ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 2; ctx.stroke();

          // Sun rays
          for (var i = 0; i < 6; i++) {
            var ry = cy - r * (0.12 + i * 0.15);
            ctx.strokeStyle = 'rgba(250,204,21,0.55)'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(w * 0.06, ry); ctx.lineTo(cx - Math.sqrt(Math.max(0, r * r - (cy - ry) * (cy - ry))), ry); ctx.stroke();
          }

          // Point at latDeg
          var rad = state.latDeg * Math.PI / 180;
          var px = cx - Math.cos(rad) * r;
          var py = cy - Math.sin(rad) * r;
          ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2);
          ctx.fillStyle = '#ef4444'; ctx.fill();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();

          var lt = Math.round(28 - state.latDeg * 0.48);
          pill(ctx, state.latDeg + '°N → 约 ' + lt + '℃', G.util.clamp(px - 68, 74, w - 74), G.util.clamp(py - 20, 48, h - 24), '#fef3c7', '#b45309', 14);
          pill(ctx, '☀️ 太阳光（低纬直射热，高纬斜射冷）', w * 0.5, 20, '#ffffff', '#1e3a8a', 13);
        } else {
          var isSum = state.landSeaSeason === 'summer';
          ctx.fillStyle = isSum ? '#fef9c3' : '#e2e8f0'; ctx.fillRect(0, 0, w, h);
          // Same latitude comparison
          var y0 = h * 0.45, bh = h * 0.42;
          rrect(ctx, w * 0.08, y0, w * 0.38, bh, 14);
          ctx.fillStyle = isSum ? '#fca5a5' : '#93c5fd'; ctx.fill();
          rrect(ctx, w * 0.54, y0, w * 0.38, bh, 14);
          ctx.fillStyle = isSum ? '#7dd3fc' : '#fdba74'; ctx.fill();

          ctx.fillStyle = '#1e293b'; ctx.font = 'bold 16px ' + FONT; ctx.textAlign = 'center';
          ctx.fillText('🏔️ 同纬度陆地', w * 0.27, y0 + 34);
          ctx.fillText('🌊 同纬度海洋', w * 0.73, y0 + 34);
          ctx.font = 'bold 28px ' + FONT;
          ctx.fillStyle = isSum ? '#b91c1c' : '#1d4ed8';
          ctx.fillText(isSum ? '32℃（热）' : '-2℃（冷）', w * 0.27, y0 + bh * 0.62);
          ctx.fillStyle = isSum ? '#0369a1' : '#c2410c';
          ctx.fillText(isSum ? '23℃（凉）' : '12℃（暖）', w * 0.73, y0 + bh * 0.62);

          pill(ctx, isSum ? '☀️ 夏季：陆地比海洋热' : '❄️ 冬季：海洋比陆地暖', w * 0.5, 22, '#ffffff', '#1e3a8a', 14);
        }
      }

      function render() {
        var ctx = cv.ctx, w = cv.w, h = cv.h;
        ctx.clearRect(0, 0, w, h);
        if (step === 'day') drawDay(ctx, w, h);
        else if (step === 'year') drawYear(ctx, w, h);
        else if (step === 'isotherm') drawIsotherm(ctx, w, h);
        else drawFactors(ctx, w, h);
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
          if (step === 'day') {
            state.dayHour = Math.min(24, state.dayHour + dt * 5);
            if (sliderEl) sliderEl.value = state.dayHour;
            if (valEl) valEl.textContent = Math.floor(state.dayHour) + '时';
            if (state.dayHour >= 24) { state.playing = false; if (playBtnEl) playBtnEl.textContent = '▶ 重播'; }
          } else if (step === 'year') {
            state.yearMonth = Math.min(12, state.yearMonth + dt * 3);
            if (sliderEl) sliderEl.value = Math.floor(state.yearMonth);
            if (state.yearMonth >= 12) { state.yearMonth = 12; state.playing = false; if (playBtnEl) playBtnEl.textContent = '▶ 重播'; }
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
