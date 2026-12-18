(function () {
  var G = window.GEO;
  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';
  var R = Math.PI / 180;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawPill(ctx, text, x, y, bg, fg, size, align) {
    ctx.save();
    ctx.font = 'bold ' + (size || 13) + 'px ' + FONT;
    var tw = ctx.measureText(text).width;
    var padX = 10, h = (size || 13) + 10, w = tw + padX * 2;
    var rx = align === 'left' ? x : (align === 'right' ? x - w : x - w / 2);
    var ry = y - h / 2;
    roundRect(ctx, rx, ry, w, h, h / 2);
    ctx.fillStyle = bg; ctx.fill();
    ctx.fillStyle = fg || '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, rx + w / 2, y + 0.5);
    ctx.restore();
  }

  function orthoInvert(nx, ny, lon0, lat0) {
    var rho = Math.hypot(nx, ny);
    if (rho > 1) return null;
    if (rho < 1e-6) return [lon0, lat0];
    var c = Math.asin(rho);
    var p0 = lat0 * R;
    var lat = Math.asin(Math.cos(c) * Math.sin(p0) + (ny * Math.sin(c) * Math.cos(p0)) / rho) / R;
    var lon = lon0 + Math.atan2(nx * Math.sin(c), rho * Math.cos(p0) * Math.cos(c) - ny * Math.sin(p0) * Math.sin(c)) / R;
    lon = ((lon + 540) % 360) - 180;
    return [lon, lat];
  }

  function fmtLat(lat) {
    var v = Math.round(lat);
    if (v === 0) return '0°（赤道）';
    return Math.abs(v) + '°' + (v > 0 ? 'N（北纬）' : 'S（南纬）');
  }
  function fmtLon(lon) {
    var v = Math.round(lon);
    if (v === 0) return '0°（本初子午线）';
    if (Math.abs(v) === 180) return '180°';
    return Math.abs(v) + '°' + (v > 0 ? 'E（东经）' : 'W（西经）');
  }
  function fmtCoordShort(lon, lat) {
    var lv = Math.round(lat), gv = Math.round(lon);
    var sLat = lv === 0 ? '0°' : (Math.abs(lv) + '°' + (lv > 0 ? 'N' : 'S'));
    var sLon = gv === 0 ? '0°' : (Math.abs(gv) === 180 ? '180°' : (Math.abs(gv) + '°' + (gv > 0 ? 'E' : 'W')));
    return sLat + ', ' + sLon;
  }

  var CITIES = [
    { name: '北京', lon: 116, lat: 40 },
    { name: '伦敦', lon: 0, lat: 51 },
    { name: '悉尼', lon: 151, lat: -34 },
    { name: '巴西利亚', lon: -48, lat: -16 }
  ];

  G.anims.register('globe', {
    title: '地球仪与经纬网',
    create: function (el, opts) {
      opts = opts || {};
      var STEPS = [
        { id: 'parts', label: '🌐 地轴与两极' },
        { id: 'lat', label: '➖ 纬线与纬度' },
        { id: 'lon', label: '📏 经线与经度' },
        { id: 'grid', label: '📍 经纬网定位' },
        { id: 'hemi', label: '🌗 半球划分' }
      ];
      var curStep = 'parts';
      for (var i = 0; i < STEPS.length; i++) {
        if (STEPS[i].id === opts.step) curStep = opts.step;
      }

      el.innerHTML = '';
      var style = document.createElement('style');
      style.textContent =
        '.an-globe-wrap{font-family:' + FONT + ';color:#1e293b;user-select:none;}' +
        '.an-globe-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;}' +
        '.an-globe-tab{border:none;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;background:#e2e8f0;color:#334155;transition:all .15s;font-family:inherit;}' +
        '.an-globe-tab.active{background:#0d9488;color:#fff;box-shadow:0 2px 8px rgba(13,148,136,.35);}' +
        '.an-globe-stage{border-radius:14px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,.18);background:#0f172a;cursor:grab;}' +
        '.an-globe-stage:active{cursor:grabbing;}' +
        '.an-globe-cap{margin-top:8px;padding:8px 12px;border-radius:10px;background:#f0fdfa;border:1px solid #99f6e4;font-size:13.5px;line-height:1.45;color:#115e59;font-weight:600;}' +
        '.an-globe-ctrl{margin-top:8px;padding:8px 12px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:13px;}' +
        '.an-globe-btn{border:none;border-radius:8px;padding:6px 11px;font-size:13px;font-weight:700;cursor:pointer;background:#0d9488;color:#fff;font-family:inherit;}' +
        '.an-globe-btn.sec{background:#e2e8f0;color:#334155;}' +
        '.an-globe-btn.sec.on{background:#f59e0b;color:#fff;}' +
        '.an-globe-slider{flex:1;min-width:110px;accent-color:#0d9488;cursor:pointer;}';
      el.appendChild(style);

      var wrap = G.util.el('div', 'an-globe-wrap');
      var tabsEl = G.util.el('div', 'an-globe-tabs');
      var stageEl = G.util.el('div', 'an-globe-stage');
      var capEl = G.util.el('div', 'an-globe-cap');
      var ctrlEl = G.util.el('div', 'an-globe-ctrl');
      wrap.appendChild(tabsEl);
      wrap.appendChild(stageEl);
      wrap.appendChild(capEl);
      wrap.appendChild(ctrlEl);
      el.appendChild(wrap);

      var cv = G.util.canvas(stageEl, 0.58, 460);
      function doResize() {
        var w = stageEl.clientWidth || 600;
        var aspect = w < 480 ? 0.88 : 0.58;
        var h = Math.min(Math.max(w * aspect, 290), 460);
        var d = window.devicePixelRatio || 1;
        cv.canvas.style.height = h + 'px';
        cv.canvas.width = Math.round(w * d);
        cv.canvas.height = Math.round(h * d);
        cv.ctx.setTransform(d, 0, 0, d, 0, 0);
        cv.w = w; cv.h = h;
      }
      doResize();

      var state = {
        lon0: 105,
        lat0: 18,
        autoSpin: true,
        dragging: false,
        dragMoved: false,
        lastX: 0, lastY: 0,
        // step lat
        selLat: 30,
        // step lon
        selLon: 120,
        // step grid
        pinLon: 116, pinLat: 40, pinName: '北京',
        // step hemi
        hemiMode: 'ew' // 'ns' or 'ew'
      };

      function getGlobeGeom() {
        var w = cv.w, h = cv.h;
        var r = Math.min(w * 0.36, h * 0.40, 165);
        return { cx: w * 0.5, cy: h * 0.52, r: r };
      }

      var tabBtns = {};
      STEPS.forEach(function (s) {
        var b = G.util.el('button', 'an-globe-tab', s.label);
        b.onclick = function () { setStep(s.id); };
        tabsEl.appendChild(b);
        tabBtns[s.id] = b;
      });

      function buildControls() {
        ctrlEl.innerHTML = '';
        if (curStep === 'parts') {
          var spinBtn = G.util.el('button', 'an-globe-btn', state.autoSpin ? '⏸ 暂停旋转' : '▶ 自动旋转');
          spinBtn.onclick = function () {
            state.autoSpin = !state.autoSpin;
            spinBtn.textContent = state.autoSpin ? '⏸ 暂停旋转' : '▶ 自动旋转';
          };
          var resetBtn = G.util.el('button', 'an-globe-btn sec', '↺ 重置视角');
          resetBtn.onclick = function () { state.lon0 = 105; state.lat0 = 18; };
          var hint = G.util.el('span', '', '🖐️ 拖动地球仪可以任意旋转观察地轴、南北极和赤道');
          hint.style.color = '#475569';
          ctrlEl.appendChild(spinBtn);
          ctrlEl.appendChild(resetBtn);
          ctrlEl.appendChild(hint);
        } else if (curStep === 'lat') {
          var lbl = G.util.el('span', '', '选择纬度：' + fmtLat(state.selLat));
          lbl.style.fontWeight = '700';
          var sl = document.createElement('input');
          sl.type = 'range'; sl.min = -80; sl.max = 80; sl.step = 5; sl.value = state.selLat;
          sl.className = 'an-globe-slider';
          sl.oninput = function () {
            state.selLat = parseFloat(sl.value);
            lbl.textContent = '选择纬度：' + fmtLat(state.selLat);
            updateCaption();
          };
          ctrlEl.appendChild(lbl);
          ctrlEl.appendChild(sl);
          [0, 23.5, 66.5, -23.5].forEach(function (lv) {
            var nm = lv === 0 ? '赤道0°' : (lv === 23.5 ? '北回归线' : (lv === 66.5 ? '北极圈' : '南回归线'));
            var b = G.util.el('button', 'an-globe-btn sec', nm);
            b.onclick = function () {
              state.selLat = lv;
              sl.value = lv;
              lbl.textContent = '选择纬度：' + fmtLat(lv);
              updateCaption();
            };
            ctrlEl.appendChild(b);
          });
        } else if (curStep === 'lon') {
          var lbl2 = G.util.el('span', '', '选择经度：' + fmtLon(state.selLon));
          lbl2.style.fontWeight = '700';
          var sl2 = document.createElement('input');
          sl2.type = 'range'; sl2.min = -180; sl2.max = 180; sl2.step = 15; sl2.value = state.selLon;
          sl2.className = 'an-globe-slider';
          sl2.oninput = function () {
            state.selLon = parseFloat(sl2.value);
            state.lon0 = state.selLon;
            state.autoSpin = false;
            lbl2.textContent = '选择经度：' + fmtLon(state.selLon);
            updateCaption();
          };
          ctrlEl.appendChild(lbl2);
          ctrlEl.appendChild(sl2);
          [{ n: '0°本初子午线', v: 0 }, { n: '120°E', v: 120 }, { n: '180°经线', v: 180 }].forEach(function (it) {
            var b = G.util.el('button', 'an-globe-btn sec', it.n);
            b.onclick = function () {
              state.selLon = it.v; state.lon0 = it.v; state.autoSpin = false;
              sl2.value = it.v; lbl2.textContent = '选择经度：' + fmtLon(it.v);
              updateCaption();
            };
            ctrlEl.appendChild(b);
          });
        } else if (curStep === 'grid') {
          var hint2 = G.util.el('span', '', '👆 点击地球任意位置读坐标，或跳到：');
          hint2.style.fontWeight = '700';
          ctrlEl.appendChild(hint2);
          CITIES.forEach(function (c) {
            var b = G.util.el('button', 'an-globe-btn sec', '📍 ' + c.name);
            b.onclick = function () {
              state.pinLon = c.lon; state.pinLat = c.lat; state.pinName = c.name;
              state.lon0 = c.lon; state.lat0 = c.lat * 0.5; state.autoSpin = false;
              updateCaption();
            };
            ctrlEl.appendChild(b);
          });
        } else if (curStep === 'hemi') {
          var bNS = G.util.el('button', 'an-globe-btn sec' + (state.hemiMode === 'ns' ? ' on' : ''), '🧭 南北半球（赤道划分）');
          var bEW = G.util.el('button', 'an-globe-btn sec' + (state.hemiMode === 'ew' ? ' on' : ''), '🌗 东西半球（20°W与160°E）');
          bNS.onclick = function () {
            state.hemiMode = 'ns'; state.lat0 = 5; state.autoSpin = false;
            bNS.className = 'an-globe-btn sec on'; bEW.className = 'an-globe-btn sec';
            updateCaption();
          };
          bEW.onclick = function () {
            state.hemiMode = 'ew'; state.lon0 = -20; state.lat0 = 15; state.autoSpin = false;
            bEW.className = 'an-globe-btn sec on'; bNS.className = 'an-globe-btn sec';
            updateCaption();
          };
          var v20 = G.util.el('button', 'an-globe-btn sec', '看 20°W');
          v20.onclick = function () { state.hemiMode = 'ew'; state.lon0 = -20; state.lat0 = 15; bEW.className = 'an-globe-btn sec on'; bNS.className = 'an-globe-btn sec'; updateCaption(); };
          var v160 = G.util.el('button', 'an-globe-btn sec', '看 160°E');
          v160.onclick = function () { state.hemiMode = 'ew'; state.lon0 = 160; state.lat0 = 15; bEW.className = 'an-globe-btn sec on'; bNS.className = 'an-globe-btn sec'; updateCaption(); };
          ctrlEl.appendChild(bNS);
          ctrlEl.appendChild(bEW);
          ctrlEl.appendChild(v20);
          ctrlEl.appendChild(v160);
        }
      }

      function updateCaption() {
        if (curStep === 'parts') {
          capEl.textContent = '🌐 地轴是人们假想的旋转轴，穿过地心；北端是北极(90°N)，南端是南极(90°S)，中间最大圆圈是赤道(0°)。';
        } else if (curStep === 'lat') {
          var pct = Math.round(Math.cos(state.selLat * R) * 100);
          var zone = Math.abs(state.selLat) < 30 ? '低纬度' : (Math.abs(state.selLat) < 60 ? '中纬度' : '高纬度');
          capEl.textContent = '➖ 纬线是圆圈、指示东西、赤道最长向两极缩短。当前 ' + fmtLat(state.selLat) + '（' + zone + '），长度约为赤道的 ' + pct + '%。';
        } else if (curStep === 'lon') {
          capEl.textContent = '📏 经线是连接南北两极的半圆，所有经线长度相等、指示南北方向！0°以东是东经(E)，以西是西经(W)。';
        } else if (curStep === 'grid') {
          var ns = state.pinLat >= 0 ? '北半球' : '南半球';
          var ew = (state.pinLon >= -20 && state.pinLon <= 160) ? '东半球' : '西半球';
          var nm = state.pinName ? ('【' + state.pinName + '】') : '选中点';
          capEl.textContent = '📍 ' + nm + ' 坐标：' + fmtCoordShort(state.pinLon, state.pinLat) + '，位于【' + ns + '、' + ew + '】！（拖动旋转，点击定位）';
        } else {
          if (state.hemiMode === 'ns') {
            capEl.textContent = '🧭 赤道（0°纬线）把地球平分为北半球和南半球：赤道以北是北半球，赤道以南是南半球。';
          } else {
            capEl.textContent = '🌗 东西半球以 20°W 和 160°E 经线圈划分（避免把欧洲、非洲国家切开）：20°W向东到160°E为东半球！';
          }
        }
      }

      function setStep(id) {
        curStep = id;
        STEPS.forEach(function (s) {
          tabBtns[s.id].className = 'an-globe-tab' + (s.id === id ? ' active' : '');
        });
        if (id === 'lon') { state.lon0 = 0; state.lat0 = 15; state.autoSpin = false; }
        else if (id === 'grid') { state.lon0 = state.pinLon; state.lat0 = state.pinLat * 0.5; state.autoSpin = false; }
        else if (id === 'hemi') { state.lon0 = -20; state.lat0 = 15; state.autoSpin = false; }
        else if (id === 'lat') { state.lat0 = 18; state.autoSpin = false; }
        else { state.autoSpin = true; }
        buildControls();
        updateCaption();
      }
      setStep(curStep);

      // Pointer drag & click
      function onDown(e) {
        state.dragging = true;
        state.dragMoved = false;
        state.autoSpin = false;
        state.lastX = e.clientX;
        state.lastY = e.clientY;
        cv.canvas.setPointerCapture && cv.canvas.setPointerCapture(e.pointerId);
      }
      function onMove(e) {
        if (!state.dragging) return;
        var dx = e.clientX - state.lastX, dy = e.clientY - state.lastY;
        if (Math.hypot(dx, dy) > 3) state.dragMoved = true;
        state.lastX = e.clientX; state.lastY = e.clientY;
        state.lon0 = ((state.lon0 - dx * 0.45 + 540) % 360) - 180;
        state.lat0 = G.util.clamp(state.lat0 + dy * 0.45, -75, 75);
      }
      function onUp(e) {
        if (!state.dragging) return;
        state.dragging = false;
        if (!state.dragMoved && curStep === 'grid') {
          var rect = cv.canvas.getBoundingClientRect();
          var px = e.clientX - rect.left, py = e.clientY - rect.top;
          var g = getGlobeGeom();
          var res = orthoInvert((px - g.cx) / g.r, -(py - g.cy) / g.r, state.lon0, state.lat0);
          if (res) {
            state.pinLon = res[0];
            state.pinLat = res[1];
            state.pinName = '';
            updateCaption();
          }
        }
      }
      cv.canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);

      function drawBackdrop(ctx, w, h) {
        var bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        bg.addColorStop(0, '#1e293b');
        bg.addColorStop(1, '#020617');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
      }

      function drawHemiOverlay(ctx, g) {
        // Draw hemisphere tint by sampling a grid on the visible disk using a small offscreen-free approach:
        // Actually drawing colored spherical strips along latitude or longitude is super crisp and fast!
        ctx.save();
        ctx.beginPath(); ctx.arc(g.cx, g.cy, g.r, 0, Math.PI * 2); ctx.clip();
        if (state.hemiMode === 'ns') {
          // Draw semi-transparent bands for N (warm amber) and S (cool cyan)
          for (var lat = 5; lat <= 85; lat += 10) {
            ctx.strokeStyle = 'rgba(251,191,36,0.22)'; ctx.lineWidth = g.r * 0.17;
            G.geo.drawLine(ctx, function (t) { return [t, lat]; }, -180, 180, g.cx, g.cy, g.r, state.lon0, state.lat0);
          }
          for (var lat2 = -85; lat2 <= -5; lat2 += 10) {
            ctx.strokeStyle = 'rgba(56,189,248,0.22)'; ctx.lineWidth = g.r * 0.17;
            G.geo.drawLine(ctx, function (t) { return [t, lat2]; }, -180, 180, g.cx, g.cy, g.r, state.lon0, state.lat0);
          }
          // Bold Equator
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4;
          G.geo.drawLine(ctx, function (t) { return [t, 0]; }, -180, 180, g.cx, g.cy, g.r, state.lon0, state.lat0);
        } else {
          // E/W hemispheres: -20 to 160 = East (amber), else West (purple)
          for (var lon = -15; lon <= 155; lon += 10) {
            ctx.strokeStyle = 'rgba(250,204,21,0.18)'; ctx.lineWidth = g.r * 0.16;
            G.geo.drawLine(ctx, function (t) { return [lon, t]; }, -88, 88, g.cx, g.cy, g.r, state.lon0, state.lat0);
          }
          for (var lon2 = -175; lon2 <= -25; lon2 += 10) {
            ctx.strokeStyle = 'rgba(168,85,247,0.22)'; ctx.lineWidth = g.r * 0.16;
            G.geo.drawLine(ctx, function (t) { return [lon2, t]; }, -88, 88, g.cx, g.cy, g.r, state.lon0, state.lat0);
          }
          for (var lon3 = 165; lon3 <= 175; lon3 += 10) {
            ctx.strokeStyle = 'rgba(168,85,247,0.22)'; ctx.lineWidth = g.r * 0.16;
            G.geo.drawLine(ctx, function (t) { return [lon3, t]; }, -88, 88, g.cx, g.cy, g.r, state.lon0, state.lat0);
          }
          // Bold 20W & 160E lines
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4;
          G.geo.drawLine(ctx, function (t) { return [-20, t]; }, -90, 90, g.cx, g.cy, g.r, state.lon0, state.lat0);
          G.geo.drawLine(ctx, function (t) { return [160, t]; }, -90, 90, g.cx, g.cy, g.r, state.lon0, state.lat0);
        }
        ctx.restore();
      }

      function render() {
        var ctx = cv.ctx, w = cv.w, h = cv.h;
        drawBackdrop(ctx, w, h);
        var g = getGlobeGeom();

        // Draw base globe
        G.geo.drawGlobe(ctx, g.cx, g.cy, g.r, {
          lon0: state.lon0,
          lat0: state.lat0,
          graticule: curStep === 'parts' ? 30 : 15,
          equator: true,
          equatorColor: curStep === 'lat' || curStep === 'parts' ? '#ef4444' : 'rgba(255,100,100,0.75)',
          borders: true
        });

        var np = G.geo.orthographic(0, 90, state.lon0, state.lat0);
        var sp = G.geo.orthographic(0, -90, state.lon0, state.lat0);
        var npx = g.cx + np.x * g.r, npy = g.cy + np.y * g.r;
        var spx = g.cx + sp.x * g.r, spy = g.cy + sp.y * g.r;

        if (curStep === 'parts') {
          // Axis rod extending out of both poles
          var dx = npx - spx, dy = npy - spy;
          var len = Math.hypot(dx, dy) || 1;
          var ux = dx / len, uy = dy / len;
          var ext = 26;
          // Dashed internal axis
          ctx.save();
          ctx.setLineDash([6, 5]);
          ctx.strokeStyle = 'rgba(253,224,71,0.7)'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(spx, spy); ctx.lineTo(npx, npy); ctx.stroke();
          ctx.setLineDash([]);
          // Protruding north & south axis rods
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4; ctx.lineCap = 'round';
          if (np.visible) {
            ctx.beginPath(); ctx.moveTo(npx, npy); ctx.lineTo(npx + ux * ext, npy + uy * ext); ctx.stroke();
            ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(npx, npy, 5.5, 0, Math.PI * 2); ctx.fill();
            drawPill(ctx, '北极 (90°N)', npx + ux * (ext + 14), npy + uy * (ext + 14), '#dc2626', '#fff', 12.5);
          }
          if (sp.visible) {
            ctx.beginPath(); ctx.moveTo(spx, spy); ctx.lineTo(spx - ux * ext, spy - uy * ext); ctx.stroke();
            ctx.fillStyle = '#3b82f6'; ctx.beginPath(); ctx.arc(spx, spy, 5.5, 0, Math.PI * 2); ctx.fill();
            drawPill(ctx, '南极 (90°S)', spx - ux * (ext + 14), spy - uy * (ext + 14), '#2563eb', '#fff', 12.5);
          }
          // Equator label
          var eqP = G.geo.orthographic(state.lon0, 0, state.lon0, state.lat0);
          if (eqP.visible) {
            drawPill(ctx, '赤道 (0°纬线)', g.cx + eqP.x * g.r, g.cy + eqP.y * g.r, 'rgba(220,38,38,0.9)', '#fff', 12.5);
          }
          drawPill(ctx, '地轴（假想轴）', g.cx - g.r - 12, g.cy - g.r * 0.45, 'rgba(202,138,4,0.9)', '#fff', 12.5, w < 520 ? 'left' : 'right');
          ctx.restore();
        } else if (curStep === 'lat') {
          // Special latitudes (tropics & polar circles)
          ctx.save();
          ctx.setLineDash([5, 4]); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.8;
          [23.5, -23.5, 66.5, -66.5].forEach(function (lv) {
            G.geo.drawLine(ctx, function (t) { return [t, lv]; }, -180, 180, g.cx, g.cy, g.r, state.lon0, state.lat0);
          });
          ctx.setLineDash([]);
          // Highlighted selected latitude
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.8;
          G.geo.drawLine(ctx, function (t) { return [t, state.selLat]; }, -180, 180, g.cx, g.cy, g.r, state.lon0, state.lat0);
          var lp = G.geo.orthographic(state.lon0, state.selLat, state.lon0, state.lat0);
          if (lp.visible) {
            drawPill(ctx, fmtLat(state.selLat), g.cx + lp.x * g.r, g.cy + lp.y * g.r - 14, '#ca8a04', '#fff', 13);
          }
          drawPill(ctx, '纬线特征：圆圈 · 指示东西 · 赤道最长', 12, 20, 'rgba(15,23,42,0.82)', '#fde047', 12.5, 'left');
          ctx.restore();
        } else if (curStep === 'lon') {
          // Prime meridian 0 deg in red, 180 deg in purple, selected in gold
          ctx.save();
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3;
          G.geo.drawLine(ctx, function (t) { return [0, t]; }, -90, 90, g.cx, g.cy, g.r, state.lon0, state.lat0);
          ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 3;
          G.geo.drawLine(ctx, function (t) { return [180, t]; }, -90, 90, g.cx, g.cy, g.r, state.lon0, state.lat0);
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
          G.geo.drawLine(ctx, function (t) { return [state.selLon, t]; }, -90, 90, g.cx, g.cy, g.r, state.lon0, state.lat0);

          var p0 = G.geo.orthographic(0, 15, state.lon0, state.lat0);
          if (p0.visible) drawPill(ctx, '0°本初子午线', g.cx + p0.x * g.r, g.cy + p0.y * g.r, '#dc2626', '#fff', 12);
          var ps = G.geo.orthographic(state.selLon, -12, state.lon0, state.lat0);
          if (ps.visible && state.selLon !== 0) drawPill(ctx, fmtLon(state.selLon), g.cx + ps.x * g.r, g.cy + ps.y * g.r, '#ca8a04', '#fff', 12.5);
          drawPill(ctx, '经线特征：半圆 · 等长 · 指示南北', 12, 20, 'rgba(15,23,42,0.82)', '#fde047', 12.5, 'left');
          ctx.restore();
        } else if (curStep === 'grid') {
          // Highlight pin's latitude & longitude lines
          ctx.save();
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.8;
          G.geo.drawLine(ctx, function (t) { return [t, state.pinLat]; }, -180, 180, g.cx, g.cy, g.r, state.lon0, state.lat0);
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.8;
          G.geo.drawLine(ctx, function (t) { return [state.pinLon, t]; }, -90, 90, g.cx, g.cy, g.r, state.lon0, state.lat0);
          var pp = G.geo.orthographic(state.pinLon, state.pinLat, state.lon0, state.lat0);
          if (pp.visible) {
            var px = g.cx + pp.x * g.r, py = g.cy + pp.y * g.r;
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
            var lbl = (state.pinName ? state.pinName + ' ' : '') + fmtCoordShort(state.pinLon, state.pinLat);
            drawPill(ctx, '📍 ' + lbl, px, py - 20, 'rgba(220,38,38,0.92)', '#fff', 12.5);
          }
          drawPill(ctx, '👆 点击地球任意点读出经纬度', 12, 20, 'rgba(15,23,42,0.82)', '#7dd3fc', 12.5, 'left');
          ctx.restore();
        } else if (curStep === 'hemi') {
          drawHemiOverlay(ctx, g);
          if (state.hemiMode === 'ns') {
            drawPill(ctx, '北半球（赤道以北）', g.cx, g.cy - g.r * 0.45, 'rgba(217,119,6,0.9)', '#fff', 13);
            drawPill(ctx, '南半球（赤道以南）', g.cx, g.cy + g.r * 0.45, 'rgba(2,132,199,0.9)', '#fff', 13);
            drawPill(ctx, '分界线：赤道 0°', 12, 20, 'rgba(220,38,38,0.9)', '#fff', 12.5, 'left');
          } else {
            var p20 = G.geo.orthographic(-20, 10, state.lon0, state.lat0);
            if (p20.visible) drawPill(ctx, '20°W 分界线', g.cx + p20.x * g.r, g.cy + p20.y * g.r, '#dc2626', '#fff', 12.5);
            var p160 = G.geo.orthographic(160, 10, state.lon0, state.lat0);
            if (p160.visible) drawPill(ctx, '160°E 分界线', g.cx + p160.x * g.r, g.cy + p160.y * g.r, '#dc2626', '#fff', 12.5);
            drawPill(ctx, '🟣 西半球 (160°E→20°W)', 12, 20, 'rgba(126,34,206,0.9)', '#fff', 12.5, 'left');
            drawPill(ctx, '🟡 东半球 (20°W→160°E)', w - 12, 20, 'rgba(202,138,4,0.9)', '#fff', 12.5, 'right');
          }
        }
      }

      var lastT = performance.now(), rafId = 0;
      function loop(now) {
        var dt = Math.min((now - lastT) / 1000, 0.05);
        lastT = now;
        if (state.autoSpin && !state.dragging) {
          state.lon0 = ((state.lon0 + dt * 18 + 540) % 360) - 180;
        }
        render();
        rafId = requestAnimationFrame(loop);
      }
      rafId = requestAnimationFrame(loop);

      window.addEventListener('resize', doResize);
      return {
        destroy: function () {
          cancelAnimationFrame(rafId);
          window.removeEventListener('resize', doResize);
          cv.canvas.removeEventListener('pointerdown', onDown);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          el.innerHTML = '';
        }
      };
    }
  });
})();
