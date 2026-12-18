(function () {
  var G = window.GEO;
  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';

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
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = fg || '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, rx + w / 2, y + 0.5);
    ctx.restore();
  }

  function lerpColor(a, b, t) {
    var r = Math.round(a[0] + (b[0] - a[0]) * t);
    var g = Math.round(a[1] + (b[1] - a[1]) * t);
    var bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function fmtHour(h) {
    var hh = Math.floor(h);
    var mm = Math.round((h - hh) * 60);
    if (mm === 60) { hh++; mm = 0; }
    return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
  }

  G.anims.register('compass', {
    title: '认识方向',
    create: function (el, opts) {
      opts = opts || {};
      var STEPS = [
        { id: 'sun', label: '☀️ 太阳辨方向' },
        { id: 'compass', label: '🧭 指南针与地图' },
        { id: 'shadow', label: '🌳 影子辨方向' }
      ];
      var curStep = 'sun';
      for (var i = 0; i < STEPS.length; i++) {
        if (STEPS[i].id === opts.step) curStep = opts.step;
      }

      el.innerHTML = '';
      var style = document.createElement('style');
      style.textContent =
        '.an-compass-wrap{font-family:' + FONT + ';color:#1e293b;user-select:none;}' +
        '.an-compass-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;}' +
        '.an-compass-tab{border:none;border-radius:999px;padding:6px 13px;font-size:13px;font-weight:700;cursor:pointer;background:#e2e8f0;color:#334155;transition:all .15s;font-family:inherit;}' +
        '.an-compass-tab.active{background:#2563eb;color:#fff;box-shadow:0 2px 8px rgba(37,99,235,.32);}' +
        '.an-compass-stage{border-radius:14px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,.12);background:#0f172a;position:relative;}' +
        '.an-compass-cap{margin-top:8px;padding:8px 12px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;font-size:13.5px;line-height:1.45;color:#1e3a8a;font-weight:600;}' +
        '.an-compass-ctrl{margin-top:8px;padding:8px 12px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:13px;}' +
        '.an-compass-btn{border:none;border-radius:8px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;background:#3b82f6;color:#fff;font-family:inherit;}' +
        '.an-compass-btn.sec{background:#e2e8f0;color:#334155;}' +
        '.an-compass-btn.sec.on{background:#f59e0b;color:#fff;}' +
        '.an-compass-slider{flex:1;min-width:120px;accent-color:#2563eb;cursor:pointer;}';
      el.appendChild(style);

      var wrap = G.util.el('div', 'an-compass-wrap');
      var tabsEl = G.util.el('div', 'an-compass-tabs');
      var stageEl = G.util.el('div', 'an-compass-stage');
      var capEl = G.util.el('div', 'an-compass-cap');
      var ctrlEl = G.util.el('div', 'an-compass-ctrl');
      wrap.appendChild(tabsEl);
      wrap.appendChild(stageEl);
      wrap.appendChild(capEl);
      wrap.appendChild(ctrlEl);
      el.appendChild(wrap);

      var cv = G.util.canvas(stageEl, 0.58, 460);
      function doResize() {
        var w = stageEl.clientWidth || 600;
        var aspect = w < 480 ? 1.15 : 0.58;
        var h = Math.min(Math.max(w * aspect, 300), 480);
        var d = window.devicePixelRatio || 1;
        cv.canvas.style.height = h + 'px';
        cv.canvas.width = Math.round(w * d);
        cv.canvas.height = Math.round(h * d);
        cv.ctx.setTransform(d, 0, 0, d, 0, 0);
        cv.w = w;
        cv.h = h;
      }
      doResize();

      // State
      var state = {
        // step 1: sun
        sunHour: 7.5,
        sunPlaying: true,
        facing: 0, // 0=东, 1=南, 2=西, 3=北
        // step 2: compass
        dialAngle: 0, // degrees rotated by user
        needleAngle: 0, // visual needle angle (0 = north up)
        needleVel: 0,
        draggingDial: false,
        dragStartA: 0,
        dragBaseDial: 0,
        selectedPlace: 0,
        // step 3: shadow
        shadowHour: 12.0,
        shadowPlaying: false
      };

      var PLACES = [
        { name: '图书馆', icon: '📚', dx: 0, dy: -0.92, dir: '正北' },
        { name: '游乐园', icon: '🎡', dx: 0, dy: 0.92, dir: '正南' },
        { name: '小超市', icon: '🏪', dx: -1, dy: 0, dir: '正西' },
        { name: '实验小学', icon: '🏫', dx: 1, dy: 0, dir: '正东' },
        { name: '荷花池', icon: '🌸', dx: 0.72, dy: -0.68, dir: '东北' },
        { name: '足球场', icon: '🏃', dx: -0.72, dy: 0.68, dir: '西南' }
      ];

      var tabBtns = {};
      STEPS.forEach(function (s) {
        var b = G.util.el('button', 'an-compass-tab', s.label);
        b.onclick = function () { setStep(s.id); };
        tabsEl.appendChild(b);
        tabBtns[s.id] = b;
      });

      var uiRefs = {};
      function buildControls() {
        ctrlEl.innerHTML = '';
        uiRefs = {};
        if (curStep === 'sun') {
          var playBtn = G.util.el('button', 'an-compass-btn', state.sunPlaying ? '⏸ 暂停' : '▶ 播放');
          playBtn.onclick = function () {
            state.sunPlaying = !state.sunPlaying;
            playBtn.textContent = state.sunPlaying ? '⏸ 暂停' : '▶ 播放';
          };
          var lbl = G.util.el('span', '', '时间：' + fmtHour(state.sunHour));
          lbl.style.fontWeight = '700';
          lbl.style.minWidth = '82px';
          var sl = document.createElement('input');
          sl.type = 'range'; sl.min = 6; sl.max = 18; sl.step = 0.05; sl.value = state.sunHour;
          sl.className = 'an-compass-slider';
          sl.oninput = function () {
            state.sunHour = parseFloat(sl.value);
            state.sunPlaying = false;
            playBtn.textContent = '▶ 播放';
            lbl.textContent = '时间：' + fmtHour(state.sunHour);
          };
          var faceNames = ['面向东', '面向南', '面向西', '面向北'];
          var fBtns = [];
          faceNames.forEach(function (nm, idx) {
            var fb = G.util.el('button', 'an-compass-btn sec' + (state.facing === idx ? ' on' : ''), nm);
            fb.onclick = function () {
              state.facing = idx;
              fBtns.forEach(function (x, j) { x.className = 'an-compass-btn sec' + (j === idx ? ' on' : ''); });
              updateCaption();
            };
            fBtns.push(fb);
          });
          ctrlEl.appendChild(playBtn);
          ctrlEl.appendChild(lbl);
          ctrlEl.appendChild(sl);
          fBtns.forEach(function (b) { ctrlEl.appendChild(b); });
          uiRefs.sunSlider = sl;
          uiRefs.sunLbl = lbl;
        } else if (curStep === 'compass') {
          var lbl2 = G.util.el('span', '', '旋转指南针外壳：0°');
          lbl2.style.fontWeight = '700';
          var sl2 = document.createElement('input');
          sl2.type = 'range'; sl2.min = -180; sl2.max = 180; sl2.step = 1; sl2.value = state.dialAngle;
          sl2.className = 'an-compass-slider';
          sl2.oninput = function () {
            var next = parseFloat(sl2.value);
            state.needleVel += (next - state.dialAngle) * 0.25;
            state.dialAngle = next;
            lbl2.textContent = '旋转指南针外壳：' + Math.round(state.dialAngle) + '°';
          };
          var resetBtn = G.util.el('button', 'an-compass-btn sec', '↺ 复位');
          resetBtn.onclick = function () {
            state.needleVel -= state.dialAngle * 0.15;
            state.dialAngle = 0;
            sl2.value = 0;
            lbl2.textContent = '旋转指南针外壳：0°';
          };
          var hint = G.util.el('span', '', '💡 点击右侧地图上的地点查看方向');
          hint.style.color = '#475569';
          ctrlEl.appendChild(lbl2);
          ctrlEl.appendChild(sl2);
          ctrlEl.appendChild(resetBtn);
          ctrlEl.appendChild(hint);
          uiRefs.dialSlider = sl2;
          uiRefs.dialLbl = lbl2;
        } else if (curStep === 'shadow') {
          var playBtn3 = G.util.el('button', 'an-compass-btn', state.shadowPlaying ? '⏸ 暂停' : '▶ 播放');
          playBtn3.onclick = function () {
            state.shadowPlaying = !state.shadowPlaying;
            playBtn3.textContent = state.shadowPlaying ? '⏸ 暂停' : '▶ 播放';
          };
          var lbl3 = G.util.el('span', '', '时间：' + fmtHour(state.shadowHour));
          lbl3.style.fontWeight = '700';
          lbl3.style.minWidth = '82px';
          var sl3 = document.createElement('input');
          sl3.type = 'range'; sl3.min = 7; sl3.max = 17; sl3.step = 0.05; sl3.value = state.shadowHour;
          sl3.className = 'an-compass-slider';
          sl3.oninput = function () {
            state.shadowHour = parseFloat(sl3.value);
            state.shadowPlaying = false;
            playBtn3.textContent = '▶ 播放';
            lbl3.textContent = '时间：' + fmtHour(state.shadowHour);
            updateCaption();
          };
          var noonBtn = G.util.el('button', 'an-compass-btn sec', '🕛 跳到正午12:00');
          noonBtn.onclick = function () {
            state.shadowHour = 12;
            state.shadowPlaying = false;
            playBtn3.textContent = '▶ 播放';
            sl3.value = 12;
            lbl3.textContent = '时间：12:00';
            updateCaption();
          };
          ctrlEl.appendChild(playBtn3);
          ctrlEl.appendChild(lbl3);
          ctrlEl.appendChild(sl3);
          ctrlEl.appendChild(noonBtn);
          uiRefs.shadowSlider = sl3;
          uiRefs.shadowLbl = lbl3;
        }
      }

      function updateCaption() {
        if (curStep === 'sun') {
          var rules = [
            '☀️ 面向东：前面是东、后面是西、左面是北、右面是南！（太阳每天东升西落）',
            '☀️ 面向南：前面是南、后面是北、左面是东、右面是西！',
            '☀️ 面向西：前面是西、后面是东、左面是南、右面是北！',
            '☀️ 面向北：前面是北、后面是南、左面是西、右面是东！（和地图方向一致）'
          ];
          capEl.textContent = rules[state.facing];
        } else if (curStep === 'compass') {
          var p = PLACES[state.selectedPlace];
          capEl.textContent = '🧭 指南针红针永远指向北方！地图上通常“上北下南、左西右东”——' + p.name + '在中心广场的【' + p.dir + '】方向。';
        } else {
          var h = state.shadowHour;
          var desc = h < 11.5 ? '上午太阳偏东，影子指向【西北/西】方向，较长。'
            : (h > 12.5 ? '下午太阳偏西，影子指向【东北/东】方向，逐渐变长。'
              : '正午12时（北半球中纬度），太阳在正南最高处，影子【最短】且指向【正北】！');
          capEl.textContent = '🌳 影子总在太阳的相反方向：' + desc;
        }
      }

      function setStep(id) {
        curStep = id;
        STEPS.forEach(function (s) {
          tabBtns[s.id].className = 'an-compass-tab' + (s.id === id ? ' active' : '');
        });
        buildControls();
        updateCaption();
      }
      setStep(curStep);

      // Pointer interaction on canvas
      function getCanvasPos(e) {
        var r = cv.canvas.getBoundingClientRect();
        var sx = r.width ? (cv.w / r.width) : 1;
        var sy = r.height ? (cv.h / r.height) : 1;
        return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
      }
      function getCompassLayout() {
        var w = cv.w, h = cv.h, narrow = w < 520;
        if (narrow) {
          return {
            cx: w * 0.5, cy: h * 0.25, cr: Math.min(w * 0.23, h * 0.17),
            mx: w * 0.5, my: h * 0.75, mw: w * 0.90, mh: h * 0.44
          };
        }
        return {
          cx: w * 0.27, cy: h * 0.52, cr: Math.min(w * 0.19, h * 0.36),
          mx: w * 0.72, my: h * 0.52, mw: w * 0.48, mh: h * 0.78
        };
      }

      function onPointerDown(e) {
        if (curStep !== 'compass') return;
        var pt = getCanvasPos(e);
        var L = getCompassLayout();
        // Check compass dial drag
        if (Math.hypot(pt.x - L.cx, pt.y - L.cy) <= L.cr * 1.15) {
          state.draggingDial = true;
          state.dragStartA = Math.atan2(pt.y - L.cy, pt.x - L.cx) * 180 / Math.PI;
          state.dragBaseDial = state.dialAngle;
          cv.canvas.setPointerCapture && cv.canvas.setPointerCapture(e.pointerId);
          return;
        }
        // Check map landmarks click (matches drawCompassStep mapCy & ry)
        var rx = L.mw * 0.34, ry = L.mh * 0.31, mapCy = L.my + 10;
        var best = -1, bestD = 50;
        for (var i = 0; i < PLACES.length; i++) {
          var px = L.mx + PLACES[i].dx * rx;
          var py = mapCy + PLACES[i].dy * ry;
          var d = Math.hypot(pt.x - px, pt.y - py);
          if (d < bestD) { bestD = d; best = i; }
        }
        if (best >= 0) {
          state.selectedPlace = best;
          updateCaption();
        }
      }
      function onPointerMove(e) {
        if (!state.draggingDial) return;
        var pt = getCanvasPos(e);
        var L = getCompassLayout();
        var a = Math.atan2(pt.y - L.cy, pt.x - L.cx) * 180 / Math.PI;
        var next = state.dragBaseDial + (a - state.dragStartA);
        while (next > 180) next -= 360;
        while (next < -180) next += 360;
        state.needleVel += (next - state.dialAngle) * 0.18;
        state.dialAngle = next;
        if (uiRefs.dialSlider) uiRefs.dialSlider.value = Math.round(next);
        if (uiRefs.dialLbl) uiRefs.dialLbl.textContent = '旋转指南针外壳：' + Math.round(next) + '°';
      }
      function onPointerUp() { state.draggingDial = false; }

      cv.canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);

      // ---- Draw Step 1: Sun ----
      function drawSunStep(ctx, w, h) {
        var t = (state.sunHour - 6) / 12; // 0 (6:00) -> 0.5 (12:00) -> 1 (18:00)
        var noonness = Math.sin(t * Math.PI); // 0 at sunrise/sunset, 1 at noon

        // Sky gradient
        var topCol = lerpColor([45, 58, 120], [56, 152, 236], noonness);
        var botCol = lerpColor([255, 168, 102], [186, 230, 253], noonness);
        var skyG = ctx.createLinearGradient(0, 0, 0, h * 0.52);
        skyG.addColorStop(0, topCol);
        skyG.addColorStop(1, botCol);
        ctx.fillStyle = skyG;
        ctx.fillRect(0, 0, w, h * 0.52);

        // Clouds
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        var c1x = (w * 0.18 + state.sunHour * 8) % (w + 80) - 40;
        ctx.beginPath(); ctx.arc(c1x, h * 0.15, 16, 0, Math.PI * 2); ctx.arc(c1x + 18, h * 0.13, 20, 0, Math.PI * 2); ctx.arc(c1x + 36, h * 0.16, 14, 0, Math.PI * 2); ctx.fill();

        // Sun arc (East on Right -> High -> West on Left)
        var arcCx = w * 0.5, arcCy = h * 0.50;
        var arcRx = w * 0.39, arcRy = h * 0.39;
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = 'rgba(255,245,180,0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(arcCx, arcCy, arcRx, arcRy, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Sun position: t=0 -> East (right, angle=0), t=0.5 -> top (-PI/2), t=1 -> West (left, -PI)
        var ang = -t * Math.PI;
        var sx = arcCx + Math.cos(ang) * arcRx;
        var sy = arcCy + Math.sin(ang) * arcRy;
        // Sun glow
        var sg = ctx.createRadialGradient(sx, sy, 6, sx, sy, 42);
        sg.addColorStop(0, 'rgba(255,245,150,0.95)');
        sg.addColorStop(0.45, 'rgba(255,200,50,0.55)');
        sg.addColorStop(1, 'rgba(255,200,50,0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sx, sy, 42, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(sx, sy, 18, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.stroke();

        // East / West sky labels
        drawPill(ctx, '东 (日出)', w * 0.88, h * 0.44, 'rgba(234,88,12,0.88)', '#fff', 13);
        drawPill(ctx, '西 (日落)', w * 0.12, h * 0.44, 'rgba(124,58,237,0.88)', '#fff', 13);

        // Ground meadow
        var grd = ctx.createLinearGradient(0, h * 0.49, 0, h);
        grd.addColorStop(0, '#86efac');
        grd.addColorStop(1, '#22c55e');
        ctx.fillStyle = grd;
        ctx.fillRect(0, h * 0.49, w, h * 0.51);

        // Perspective compass disk on ground
        var gx = w * 0.5, gy = h * 0.75;
        var grx = Math.min(w * 0.34, 195), gry = Math.min(h * 0.19, 82);
        ctx.save();
        ctx.beginPath(); ctx.ellipse(gx, gy, grx, gry, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
        ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 3; ctx.stroke();
        // Cross lines
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx - grx * 0.86, gy); ctx.lineTo(gx + grx * 0.86, gy);
        ctx.moveTo(gx, gy - gry * 0.82); ctx.lineTo(gx, gy + gry * 0.82);
        ctx.stroke();
        ctx.restore();

        // Direction markers on ground: Right=东, Down=南, Left=西, Up=北
        var dirs = [
          { name: '东', x: gx + grx * 0.92, y: gy, col: '#ea580c' },
          { name: '南', x: gx, y: gy + gry * 0.92, col: '#2563eb' },
          { name: '西', x: gx - grx * 0.92, y: gy, col: '#7c3aed' },
          { name: '北', x: gx, y: gy - gry * 0.92, col: '#dc2626' }
        ];
        // Relative labels based on state.facing (0=东, 1=南, 2=西, 3=北)
        var relNames = ['前', '右', '后', '左'];
        for (var i = 0; i < 4; i++) {
          var relIdx = (i - state.facing + 4) % 4;
          var txt = dirs[i].name + '（' + relNames[relIdx] + '）';
          var isFront = relIdx === 0;
          drawPill(ctx, txt, dirs[i].x, dirs[i].y, isFront ? '#f59e0b' : dirs[i].col, '#fff', isFront ? 14 : 13);
        }

        // Cute kid in center with facing arrow
        var fAng = [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5][state.facing];
        var ax = gx + Math.cos(fAng) * (grx * 0.36);
        var ay = gy + Math.sin(fAng) * (gry * 0.42);
        ctx.save();
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(ax, ay); ctx.stroke();
        // Arrowhead
        var ha = Math.atan2(ay - gy, ax - gx);
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(ax + Math.cos(ha) * 10, ay + Math.sin(ha) * 10);
        ctx.lineTo(ax + Math.cos(ha + 2.4) * 10, ay + Math.sin(ha + 2.4) * 10);
        ctx.lineTo(ax + Math.cos(ha - 2.4) * 10, ay + Math.sin(ha - 2.4) * 10);
        ctx.closePath(); ctx.fill();
        ctx.restore();

        // Kid body & head
        ctx.save();
        ctx.fillStyle = '#3b82f6';
        roundRect(ctx, gx - 12, gy - 32, 24, 24, 8); ctx.fill();
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath(); ctx.arc(gx, gy - 44, 15, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#9a3412'; ctx.lineWidth = 1.5; ctx.stroke();
        // Hair cap
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.arc(gx, gy - 47, 15, Math.PI, Math.PI * 2); ctx.fill();
        // Eyes shifted toward facing direction
        var ex = state.facing === 0 ? 4 : (state.facing === 2 ? -4 : 0);
        if (state.facing !== 3) {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath(); ctx.arc(gx - 4 + ex, gy - 44, 2, 0, Math.PI * 2); ctx.arc(gx + 4 + ex, gy - 44, 2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#9a3412'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(gx + ex, gy - 40, 4, 0.2, Math.PI - 0.2); ctx.stroke();
        }
        ctx.restore();

        // Time badge
        drawPill(ctx, '⏰ ' + fmtHour(state.sunHour), 14, 22, 'rgba(15,23,42,0.72)', '#fff', 13, 'left');
      }

      // ---- Draw Step 2: Compass & Map ----
      function drawCompassStep(ctx, w, h) {
        // Soft light background
        var bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#f0f9ff');
        bg.addColorStop(1, '#e0f2fe');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        var L = getCompassLayout();

        // --- Left/Top: Interactive Compass ---
        ctx.save();
        ctx.translate(L.cx, L.cy);
        // Outer metallic case
        ctx.shadowColor = 'rgba(15,23,42,0.22)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
        ctx.beginPath(); ctx.arc(0, 0, L.cr, 0, Math.PI * 2);
        ctx.fillStyle = '#334155'; ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.beginPath(); ctx.arc(0, 0, L.cr * 0.9, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff'; ctx.fill();

        // Rotatable dial markings
        ctx.save();
        ctx.rotate(state.dialAngle * Math.PI / 180);
        for (var a = 0; a < 360; a += 15) {
          var rad = a * Math.PI / 180;
          var major = a % 90 === 0;
          ctx.strokeStyle = major ? '#0f172a' : '#94a3b8';
          ctx.lineWidth = major ? 2.5 : 1.2;
          ctx.beginPath();
          ctx.moveTo(Math.sin(rad) * L.cr * (major ? 0.76 : 0.82), -Math.cos(rad) * L.cr * (major ? 0.76 : 0.82));
          ctx.lineTo(Math.sin(rad) * L.cr * 0.89, -Math.cos(rad) * L.cr * 0.89);
          ctx.stroke();
        }
        ctx.font = 'bold 14px ' + FONT;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        var marks = [
          { t: '北N', a: 0, c: '#dc2626' },
          { t: '东E', a: 90, c: '#334155' },
          { t: '南S', a: 180, c: '#2563eb' },
          { t: '西W', a: 270, c: '#334155' }
        ];
        marks.forEach(function (m) {
          var r = m.a * Math.PI / 180;
          ctx.fillStyle = m.c;
          ctx.fillText(m.t, Math.sin(r) * L.cr * 0.60, -Math.cos(r) * L.cr * 0.60);
        });
        ctx.restore();

        // Magnetic needle (always points true North = up, with spring oscillation)
        ctx.save();
        ctx.rotate(state.needleAngle * Math.PI / 180);
        var nl = L.cr * 0.72, nw = L.cr * 0.14;
        // North red half
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.moveTo(0, -nl); ctx.lineTo(nw, 0); ctx.lineTo(-nw, 0); ctx.closePath(); ctx.fill();
        // South blue/silver half
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath(); ctx.moveTo(0, nl); ctx.lineTo(nw, 0); ctx.lineTo(-nw, 0); ctx.closePath(); ctx.fill();
        // Pivot pin
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#854d0e'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.restore();
        ctx.restore();

        drawPill(ctx, '拖动或滑块旋转表盘', L.cx, L.cy + L.cr + 16, 'rgba(30,41,59,0.82)', '#fff', 12.5);
        drawPill(ctx, '⬆ 真实北方', L.cx, L.cy - L.cr - 14, '#dc2626', '#fff', 12.5);

        // --- Right/Bottom: Mini Map ---
        var mx0 = L.mx - L.mw / 2, my0 = L.my - L.mh / 2;
        ctx.save();
        ctx.shadowColor = 'rgba(15,23,42,0.12)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
        roundRect(ctx, mx0, my0, L.mw, L.mh, 14);
        ctx.fillStyle = '#fefce8'; ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 2; ctx.stroke();

        // Map grid roads
        ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(mx0 + 18, L.my); ctx.lineTo(mx0 + L.mw - 18, L.my);
        ctx.moveTo(L.mx, my0 + 18); ctx.lineTo(L.mx, my0 + L.mh - 18);
        ctx.stroke();

        // Map title & N arrow
        ctx.fillStyle = '#854d0e'; ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText('🗺️ 小镇地图（上北下南，左西右东）', mx0 + 12, my0 + 10);
        // N arrow top-right
        var nx = mx0 + L.mw - 24, ny = my0 + 26;
        ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(nx, ny + 14); ctx.lineTo(nx, ny - 6); ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.moveTo(nx, ny - 12); ctx.lineTo(nx - 5, ny - 3); ctx.lineTo(nx + 5, ny - 3); ctx.closePath(); ctx.fill();
        ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('北', nx, ny + 18);

        // Selected line from center
        var rx = L.mw * 0.34, ry = L.mh * 0.31;
        var mapCy = L.my + 10;
        var sel = PLACES[state.selectedPlace];
        var sx = L.mx + sel.dx * rx, sy = mapCy + sel.dy * ry;
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(L.mx, mapCy); ctx.lineTo(sx, sy); ctx.stroke();
        ctx.restore();

        // Center square
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath(); ctx.arc(L.mx, mapCy, 11, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText('中心广场', L.mx, mapCy + 13);

        // Landmarks
        for (var i = 0; i < PLACES.length; i++) {
          var p = PLACES[i];
          var px = L.mx + p.dx * rx, py = mapCy + p.dy * ry;
          var isSel = i === state.selectedPlace;
          ctx.beginPath(); ctx.arc(px, py, isSel ? 17 : 14, 0, Math.PI * 2);
          ctx.fillStyle = isSel ? '#dbeafe' : '#ffffff'; ctx.fill();
          ctx.strokeStyle = isSel ? '#2563eb' : '#94a3b8'; ctx.lineWidth = isSel ? 3 : 1.5; ctx.stroke();
          ctx.font = '15px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(p.icon, px, py + 1);
          ctx.font = 'bold 12.5px ' + FONT;
          ctx.fillStyle = isSel ? '#1d4ed8' : '#334155';
          ctx.fillText(p.name, px, py + 23);
        }
        ctx.restore();
      }

      // ---- Draw Step 3: Shadow ----
      function drawShadowStep(ctx, w, h) {
        var hVal = state.shadowHour; // 7 to 17
        var t = (hVal - 6) / 12; // 0..1
        var noonness = Math.sin(t * Math.PI);

        // Sky
        var skyG = ctx.createLinearGradient(0, 0, 0, h * 0.48);
        skyG.addColorStop(0, lerpColor([56, 86, 160], [56, 152, 236], noonness));
        skyG.addColorStop(1, lerpColor([253, 186, 116], [186, 230, 253], noonness));
        ctx.fillStyle = skyG;
        ctx.fillRect(0, 0, w, h * 0.48);

        // Ground
        var grd = ctx.createLinearGradient(0, h * 0.46, 0, h);
        grd.addColorStop(0, '#bbf7d0');
        grd.addColorStop(1, '#4ade80');
        ctx.fillStyle = grd;
        ctx.fillRect(0, h * 0.46, w, h * 0.54);

        // Ground compass ellipse (North = UP, South = DOWN, East = RIGHT, West = LEFT)
        var gx = w * 0.5, gy = h * 0.72;
        var grx = Math.min(w * 0.38, 220), gry = Math.min(h * 0.21, 90);
        ctx.save();
        ctx.beginPath(); ctx.ellipse(gx, gy, grx, gry, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.72)'; ctx.fill();
        ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(gx - grx * 0.88, gy); ctx.lineTo(gx + grx * 0.88, gy);
        ctx.moveTo(gx, gy - gry * 0.85); ctx.lineTo(gx, gy + gry * 0.85);
        ctx.stroke();
        ctx.restore();

        drawPill(ctx, '北', gx, gy - gry - 2, '#dc2626', '#fff', 13);
        drawPill(ctx, '南', gx, gy + gry + 2, '#2563eb', '#fff', 13);
        drawPill(ctx, '东', gx + grx + 12, gy, '#ea580c', '#fff', 13);
        drawPill(ctx, '西', gx - grx - 12, gy, '#7c3aed', '#fff', 13);

        // Sun arc across southern sky (visualized above horizon)
        var sunAng = -t * Math.PI; // 0 (right/East) -> -PI/2 (top/South noon) -> -PI (left/West)
        var sx = w * 0.5 + Math.cos(sunAng) * (w * 0.38);
        var sy = h * 0.44 + Math.sin(sunAng) * (h * 0.34);

        // Sun rays toward pole
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(250,204,21,0.75)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(gx, gy - 58); ctx.stroke();
        ctx.restore();

        // Sun
        var sg = ctx.createRadialGradient(sx, sy, 5, sx, sy, 34);
        sg.addColorStop(0, '#fef08a'); sg.addColorStop(0.5, 'rgba(250,204,21,0.55)'); sg.addColorStop(1, 'rgba(250,204,21,0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(sx, sy, 15, 0, Math.PI * 2); ctx.fill();

        // Shadow vector on ground!
        // Hour angle from noon: -5h (7:00) -> +5h (17:00).
        // Morning (h<12): sun in E/SE -> shadow points W/NW (dx < 0, dy < 0).
        // Noon (h=12): sun due S -> shadow points due N (dx = 0, dy < 0, shortest).
        // Afternoon (h>12): sun in W/SW -> shadow points E/NE (dx > 0, dy < 0).
        var hrOff = (hVal - 12); // -5..+5
        var shDx = (hrOff / 5) * grx * 0.84;
        var shDy = -(0.42 + Math.abs(hrOff) / 5 * 0.25) * gry;
        var shEndX = gx + shDx, shEndY = gy + shDy;

        // Draw shadow polygon
        ctx.save();
        ctx.fillStyle = 'rgba(15,23,42,0.42)';
        ctx.beginPath();
        ctx.moveTo(gx - 5, gy);
        ctx.lineTo(gx + 5, gy);
        ctx.lineTo(shEndX + 3, shEndY);
        ctx.lineTo(shEndX - 3, shEndY);
        ctx.closePath();
        ctx.fill();
        // Shadow tip marker
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(shEndX, shEndY, 4, 0, Math.PI * 2); ctx.fill();
        var shLblX = Math.abs(hrOff) < 1.2 ? (shEndX - 36) : shEndX;
        var shLblY = Math.abs(hrOff) < 1.2 ? shEndY : (shEndY - 16);
        drawPill(ctx, '影子', shLblX, shLblY, 'rgba(15,23,42,0.82)', '#fff', 12.5);
        ctx.restore();

        // Vertical pole / flagpole in center
        ctx.save();
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy - 62); ctx.stroke();
        // Little red flag on top
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.moveTo(gx, gy - 62); ctx.lineTo(gx + 22, gy - 54); ctx.lineTo(gx, gy - 46); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(gx, gy - 64, 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Info badges top-left
        var sunPos = hrOff < -0.5 ? '东南' : (hrOff > 0.5 ? '西南' : '正南');
        var shDir = hrOff < -0.5 ? '西北' : (hrOff > 0.5 ? '东北' : '正北');
        var shLen = Math.abs(hrOff) < 0.6 ? '最短' : (Math.abs(hrOff) > 3.2 ? '很长' : '中等');
        drawPill(ctx, '⏰ ' + fmtHour(hVal) + '  太阳:' + sunPos + '  影子:' + shDir + '(' + shLen + ')', 12, 22, 'rgba(15,23,42,0.78)', '#fff', 13, 'left');
      }

      var lastT = performance.now(), rafId = 0;
      function loop(now) {
        var dt = Math.min((now - lastT) / 1000, 0.05);
        lastT = now;

        if (curStep === 'sun' && state.sunPlaying) {
          state.sunHour += dt * 1.1;
          if (state.sunHour > 18) state.sunHour = 6;
          if (uiRefs.sunSlider) uiRefs.sunSlider.value = state.sunHour;
          if (uiRefs.sunLbl) uiRefs.sunLbl.textContent = '时间：' + fmtHour(state.sunHour);
        } else if (curStep === 'compass') {
          // Spring physics for magnetic needle returning to 0 (North)
          var k = 42, damp = 5.5;
          var acc = -k * state.needleAngle - damp * state.needleVel;
          state.needleVel += acc * dt;
          state.needleAngle += state.needleVel * dt;
        } else if (curStep === 'shadow' && state.shadowPlaying) {
          state.shadowHour += dt * 1.0;
          if (state.shadowHour > 17) state.shadowHour = 7;
          if (uiRefs.shadowSlider) uiRefs.shadowSlider.value = state.shadowHour;
          if (uiRefs.shadowLbl) uiRefs.shadowLbl.textContent = '时间：' + fmtHour(state.shadowHour);
          updateCaption();
        }

        var ctx = cv.ctx;
        ctx.clearRect(0, 0, cv.w, cv.h);
        if (curStep === 'sun') drawSunStep(ctx, cv.w, cv.h);
        else if (curStep === 'compass') drawCompassStep(ctx, cv.w, cv.h);
        else drawShadowStep(ctx, cv.w, cv.h);

        rafId = requestAnimationFrame(loop);
      }
      rafId = requestAnimationFrame(loop);

      window.addEventListener('resize', doResize);

      return {
        destroy: function () {
          cancelAnimationFrame(rafId);
          window.removeEventListener('resize', doResize);
          cv.canvas.removeEventListener('pointerdown', onPointerDown);
          window.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', onPointerUp);
          el.innerHTML = '';
        }
      };
    }
  });
})();
