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
    ctx.fillStyle = bg; ctx.fill();
    ctx.fillStyle = fg || '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, rx + w / 2, y + 0.5);
    ctx.restore();
  }

  function fmtHour(h) {
    h = ((h % 24) + 24) % 24;
    var hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
  }

  G.anims.register('rotation', {
    title: '地球自转',
    create: function (el, opts) {
      opts = opts || {};
      var STEPS = [
        { id: 'dir', label: '🔄 自转方向' },
        { id: 'daynight', label: '🌗 昼夜交替' },
        { id: 'time', label: '⏰ 时间差异' },
        { id: 'sun', label: '🌅 东升西落' }
      ];
      var curStep = 'dir';
      for (var i = 0; i < STEPS.length; i++) {
        if (STEPS[i].id === opts.step) curStep = opts.step;
      }

      el.innerHTML = '';
      var style = document.createElement('style');
      style.textContent =
        '.an-rot-wrap{font-family:' + FONT + ';color:#1e293b;user-select:none;}' +
        '.an-rot-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;}' +
        '.an-rot-tab{border:none;border-radius:999px;padding:6px 13px;font-size:13px;font-weight:700;cursor:pointer;background:#e2e8f0;color:#334155;transition:all .15s;font-family:inherit;}' +
        '.an-rot-tab.active{background:#2563eb;color:#fff;box-shadow:0 2px 8px rgba(37,99,235,.35);}' +
        '.an-rot-stage{border-radius:14px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,.18);background:#020617;cursor:grab;}' +
        '.an-rot-stage:active{cursor:grabbing;}' +
        '.an-rot-cap{margin-top:8px;padding:8px 12px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;font-size:13.5px;line-height:1.45;color:#1e3a8a;font-weight:600;}' +
        '.an-rot-ctrl{margin-top:8px;padding:8px 12px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:13px;}' +
        '.an-rot-btn{border:none;border-radius:8px;padding:6px 11px;font-size:13px;font-weight:700;cursor:pointer;background:#2563eb;color:#fff;font-family:inherit;}' +
        '.an-rot-btn.sec{background:#e2e8f0;color:#334155;}' +
        '.an-rot-btn.sec.on{background:#f59e0b;color:#fff;}' +
        '.an-rot-slider{flex:1;min-width:110px;accent-color:#2563eb;cursor:pointer;}';
      el.appendChild(style);

      var wrap = G.util.el('div', 'an-rot-wrap');
      var tabsEl = G.util.el('div', 'an-rot-tabs');
      var stageEl = G.util.el('div', 'an-rot-stage');
      var capEl = G.util.el('div', 'an-rot-cap');
      var ctrlEl = G.util.el('div', 'an-rot-ctrl');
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
        time: 0,
        playing: true,
        // dir step
        viewMode: 'side', // 'side' | 'north' | 'south'
        lon0: 110,
        lat0: 15,
        dragging: false,
        lastX: 0, lastY: 0,
        // daynight & time steps: Beijing solar hour (0..24)
        bjHour: 6.5,
        // sun step: local hour 5..19
        sunHour: 8.5
      };

      var tabBtns = {};
      STEPS.forEach(function (s) {
        var b = G.util.el('button', 'an-rot-tab', s.label);
        b.onclick = function () { setStep(s.id); };
        tabsEl.appendChild(b);
        tabBtns[s.id] = b;
      });

      var uiRefs = {};
      function buildControls() {
        ctrlEl.innerHTML = '';
        uiRefs = {};
        var playBtn = G.util.el('button', 'an-rot-btn', state.playing ? '⏸ 暂停' : '▶ 播放');
        playBtn.onclick = function () {
          state.playing = !state.playing;
          playBtn.textContent = state.playing ? '⏸ 暂停' : '▶ 播放';
        };
        ctrlEl.appendChild(playBtn);
        uiRefs.playBtn = playBtn;

        if (curStep === 'dir') {
          var views = [
            { id: 'side', n: '🌍 侧视（自西向东）', lat: 15 },
            { id: 'north', n: '⬆️ 北极上空（逆时针）', lat: 90 },
            { id: 'south', n: '⬇️ 南极上空（顺时针）', lat: -90 }
          ];
          var vBtns = [];
          views.forEach(function (v) {
            var b = G.util.el('button', 'an-rot-btn sec' + (state.viewMode === v.id ? ' on' : ''), v.n);
            b.onclick = function () {
              state.viewMode = v.id;
              state.lat0 = v.lat;
              vBtns.forEach(function (x, j) { x.className = 'an-rot-btn sec' + (views[j].id === v.id ? ' on' : ''); });
              updateCaption();
            };
            vBtns.push(b);
            ctrlEl.appendChild(b);
          });
        } else if (curStep === 'daynight') {
          var lbl = G.util.el('span', '', '北京时间：' + fmtHour(state.bjHour));
          lbl.style.fontWeight = '700'; lbl.style.minWidth = '106px';
          var sl = document.createElement('input');
          sl.type = 'range'; sl.min = 0; sl.max = 24; sl.step = 0.1; sl.value = state.bjHour;
          sl.className = 'an-rot-slider';
          sl.oninput = function () {
            state.bjHour = parseFloat(sl.value);
            state.playing = false;
            playBtn.textContent = '▶ 播放';
            lbl.textContent = '北京时间：' + fmtHour(state.bjHour);
            updateCaption();
          };
          ctrlEl.appendChild(lbl);
          ctrlEl.appendChild(sl);
          [{ n: '🌅 日出06时', v: 6 }, { n: '☀️ 正午12时', v: 12 }, { n: '🌇 日落18时', v: 18 }, { n: '🌙 午夜00时', v: 0 }].forEach(function (pr) {
            var b = G.util.el('button', 'an-rot-btn sec', pr.n);
            b.onclick = function () {
              state.bjHour = pr.v; state.playing = false; playBtn.textContent = '▶ 播放';
              sl.value = pr.v; lbl.textContent = '北京时间：' + fmtHour(pr.v);
              updateCaption();
            };
            ctrlEl.appendChild(b);
          });
          uiRefs.bjSlider = sl; uiRefs.bjLbl = lbl;
        } else if (curStep === 'time') {
          var lbl2 = G.util.el('span', '', '北京时间：' + fmtHour(state.bjHour));
          lbl2.style.fontWeight = '700'; lbl2.style.minWidth = '106px';
          var sl2 = document.createElement('input');
          sl2.type = 'range'; sl2.min = 0; sl2.max = 24; sl2.step = 0.1; sl2.value = state.bjHour;
          sl2.className = 'an-rot-slider';
          sl2.oninput = function () {
            state.bjHour = parseFloat(sl2.value);
            state.playing = false;
            playBtn.textContent = '▶ 播放';
            lbl2.textContent = '北京时间：' + fmtHour(state.bjHour);
            updateCaption();
          };
          ctrlEl.appendChild(lbl2);
          ctrlEl.appendChild(sl2);
          uiRefs.bjSlider = sl2; uiRefs.bjLbl = lbl2;
        } else if (curStep === 'sun') {
          var lbl3 = G.util.el('span', '', '当地时间：' + fmtHour(state.sunHour));
          lbl3.style.fontWeight = '700'; lbl3.style.minWidth = '106px';
          var sl3 = document.createElement('input');
          sl3.type = 'range'; sl3.min = 5.5; sl3.max = 18.5; sl3.step = 0.05; sl3.value = state.sunHour;
          sl3.className = 'an-rot-slider';
          sl3.oninput = function () {
            state.sunHour = parseFloat(sl3.value);
            state.playing = false;
            playBtn.textContent = '▶ 播放';
            lbl3.textContent = '当地时间：' + fmtHour(state.sunHour);
            updateCaption();
          };
          ctrlEl.appendChild(lbl3);
          ctrlEl.appendChild(sl3);
          uiRefs.sunSlider = sl3; uiRefs.sunLbl = lbl3;
        }
      }

      function updateCaption() {
        if (curStep === 'dir') {
          if (state.viewMode === 'north') capEl.textContent = '⬆️ 从北极上空俯视：地球呈【逆时针】方向自转！（口诀：北逆南顺）';
          else if (state.viewMode === 'south') capEl.textContent = '⬇️ 从南极上空俯视：地球呈【顺时针】方向自转！（口诀：北逆南顺）';
          else capEl.textContent = '🔄 地球绕地轴【自西向东】不停自转，周期约 24 小时（一天）！切换视角看看北极和南极！';
        } else if (curStep === 'daynight') {
          var h = state.bjHour;
          var phase = (h >= 5 && h < 7.5) ? '清晨日出（正跨过晨线进入白天）'
            : (h >= 7.5 && h < 16.5) ? '白天（昼半球）'
              : (h >= 16.5 && h < 19) ? '傍晚日落（即将进入夜半球）' : '黑夜（夜半球）';
          capEl.textContent = '🌗 地球不透明，太阳只能照亮一半，自转产生昼夜交替！此时北京 ' + fmtHour(h) + '：' + phase + '。';
        } else if (curStep === 'time') {
          var bj = state.bjHour;
          var tk = (bj + 1) % 24;
          var ld = (bj - 8 + 24) % 24;
          capEl.textContent = '⏰ 地球自西向东转，东边先见日出（东早西晚）！东京 ' + fmtHour(tk) + ' > 北京 ' + fmtHour(bj) + ' > 伦敦 ' + fmtHour(ld) + '。';
        } else {
          capEl.textContent = '🌅 太阳并没有绕地球转！是因为地球【自西向东】自转，地面上的人才会看到太阳每天【东升西落】！';
        }
      }

      function setStep(id) {
        curStep = id;
        STEPS.forEach(function (s) {
          tabBtns[s.id].className = 'an-rot-tab' + (s.id === id ? ' active' : '');
        });
        if (id === 'dir') { state.viewMode = 'side'; state.lat0 = 15; }
        buildControls();
        updateCaption();
      }
      setStep(curStep);

      // Drag globe in 'dir' step
      function onDown(e) {
        if (curStep !== 'dir') return;
        state.dragging = true;
        state.lastX = e.clientX; state.lastY = e.clientY;
        cv.canvas.setPointerCapture && cv.canvas.setPointerCapture(e.pointerId);
      }
      function onMove(e) {
        if (!state.dragging) return;
        var dx = e.clientX - state.lastX, dy = e.clientY - state.lastY;
        state.lastX = e.clientX; state.lastY = e.clientY;
        state.lon0 = ((state.lon0 - dx * 0.45 + 540) % 360) - 180;
        state.lat0 = G.util.clamp(state.lat0 + dy * 0.45, -90, 90);
      }
      function onUp() { state.dragging = false; }
      cv.canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);

      function drawSpace(ctx, w, h) {
        var bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
        bg.addColorStop(0, '#172554');
        bg.addColorStop(1, '#020617');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
      }

      // ---- Step 1: Direction ----
      function drawDirStep(ctx, w, h) {
        drawSpace(ctx, w, h);
        var cx = w * 0.5, cy = h * 0.52;
        var r = Math.min(w * 0.34, h * 0.38, 155);

        G.geo.drawGlobe(ctx, cx, cy, r, {
          lon0: state.lon0, lat0: state.lat0, graticule: 30, equator: true,
          highlight: { CHN: '#f59e0b' }
        });

        // Draw clear rotation direction arrows
        ctx.save();
        ctx.strokeStyle = '#facc15'; ctx.fillStyle = '#facc15'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        if (state.viewMode === 'side') {
          // Curved arrow across front from West (left) to East (right)
          var y0 = cy + r * 0.14;
          ctx.beginPath();
          ctx.moveTo(cx - r * 0.65, y0);
          ctx.quadraticCurveTo(cx, y0 + r * 0.24, cx + r * 0.65, y0);
          ctx.stroke();
          // Arrowhead pointing right
          ctx.beginPath();
          ctx.moveTo(cx + r * 0.72, y0 - 3);
          ctx.lineTo(cx + r * 0.56, y0 - 11);
          ctx.lineTo(cx + r * 0.58, y0 + 10);
          ctx.closePath(); ctx.fill();
          drawPill(ctx, '自西向东 ➔', cx, y0 + r * 0.28, 'rgba(202,138,4,0.92)', '#fff', 13);
          drawPill(ctx, '西', cx - r - 20, cy, 'rgba(30,41,59,0.85)', '#cbd5e1', 13);
          drawPill(ctx, '东', cx + r + 20, cy, 'rgba(30,41,59,0.85)', '#cbd5e1', 13);
        } else {
          // Circular arc arrow around pole: North = counterclockwise, South = clockwise
          var ar = r + 18;
          var ccw = state.viewMode === 'north';
          for (var k = 0; k < 2; k++) {
            var a0 = k * Math.PI + 0.35 + (ccw ? -state.time * 0.6 : state.time * 0.6);
            var a1 = a0 + (ccw ? -1.4 : 1.4);
            ctx.beginPath();
            ctx.arc(cx, cy, ar, a0, a1, ccw);
            ctx.stroke();
            var tx = cx + Math.cos(a1) * ar, ty = cy + Math.sin(a1) * ar;
            var tang = a1 + (ccw ? -Math.PI / 2 : Math.PI / 2);
            ctx.beginPath();
            ctx.moveTo(tx + Math.cos(tang) * 10, ty + Math.sin(tang) * 10);
            ctx.lineTo(tx + Math.cos(tang + 2.4) * 10, ty + Math.sin(tang + 2.4) * 10);
            ctx.lineTo(tx + Math.cos(tang - 2.4) * 10, ty + Math.sin(tang - 2.4) * 10);
            ctx.closePath(); ctx.fill();
          }
          // Center pole dot
          ctx.fillStyle = ccw ? '#ef4444' : '#38bdf8';
          ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
          drawPill(ctx, ccw ? '北极点 N（逆时针 ↺）' : '南极点 S（顺时针 ↻）', cx, cy - 22, ccw ? '#dc2626' : '#0284c7', '#fff', 13);
        }
        ctx.restore();

        drawPill(ctx, '💡 记忆口诀：北逆南顺（周期约24小时）', 12, 20, 'rgba(15,23,42,0.82)', '#fde047', 12.5, 'left');
      }

      // ---- Step 2: Day & Night ----
      function drawDayNightStep(ctx, w, h) {
        drawSpace(ctx, w, h);
        var cx = w * 0.42, cy = h * 0.52;
        var r = Math.min(w * 0.31, h * 0.38, 148);

        // Sun rays coming from the RIGHT side
        var sunX = w + r * 0.45;
        var sg = ctx.createRadialGradient(w, cy, 10, w, cy, w * 0.35);
        sg.addColorStop(0, 'rgba(253,224,71,0.55)');
        sg.addColorStop(1, 'rgba(253,224,71,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(w * 0.55, 0, w * 0.45, h);

        ctx.save();
        ctx.strokeStyle = 'rgba(253,224,71,0.72)'; ctx.lineWidth = 2.2;
        for (var k = -2; k <= 2; k++) {
          var ry = cy + k * (r * 0.42);
          var x1 = w - 16, x2 = cx + r + 18;
          if (x1 > x2 + 12) {
            ctx.beginPath(); ctx.moveTo(x1, ry); ctx.lineTo(x2, ry); ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.moveTo(x2 - 8, ry); ctx.lineTo(x2 + 2, ry - 4.5); ctx.lineTo(x2 + 2, ry + 4.5); ctx.closePath(); ctx.fill();
          }
        }
        ctx.restore();
        drawPill(ctx, '☀️ 太阳平行光线', w - 12, 22, 'rgba(234,88,12,0.9)', '#fff', 13, 'right');

        // Subsolar longitude from Beijing solar hour:
        // bjHour = 12 + (116 - sunLon) / 15  =>  sunLon = 116 - (bjHour - 12) * 15
        var sunLon = ((116 - (state.bjHour - 12) * 15) % 360 + 540) % 360 - 180;
        // View centered 90 deg west of sunLon so the sun is strictly on the RIGHT edge!
        var lon0 = ((sunLon - 90) % 360 + 540) % 360 - 180;

        G.geo.drawGlobe(ctx, cx, cy, r, {
          lon0: lon0, lat0: 10, graticule: 15, equator: true,
          highlight: { CHN: '#f59e0b' },
          shade: { sunLon: sunLon, sunLat: 0, line: true, lineColor: '#facc15', color: 'rgba(2,8,35,0.62)' }
        });

        // Pin Beijing if visible on front
        var bjP = G.geo.orthographic(116, 40, lon0, 10);
        if (bjP.visible) {
          var bx = cx + bjP.x * r, by = cy + bjP.y * r;
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
          drawPill(ctx, '🇨🇳 北京 ' + fmtHour(state.bjHour), bx, by - 18, 'rgba(220,38,38,0.92)', '#fff', 12.5);
        } else {
          drawPill(ctx, '🇨🇳 北京在地球背面（' + fmtHour(state.bjHour) + '）', cx, cy + r + 18, 'rgba(30,41,59,0.9)', '#cbd5e1', 12.5);
        }

        // Labels: Night half (left), Day half (right), Terminator (center)
        drawPill(ctx, '🌙 夜半球', cx - r * 0.56, cy + r * 0.55, 'rgba(15,23,42,0.85)', '#93c5fd', 12.5);
        drawPill(ctx, '☀️ 昼半球', cx + r * 0.56, cy + r * 0.55, 'rgba(234,88,12,0.88)', '#fff', 12.5);
        drawPill(ctx, '晨线（晨昏线）', cx, cy - r - 14, 'rgba(202,138,4,0.95)', '#fff', 12.5);
      }

      // ---- Step 3: Time Difference ----
      function drawTimeStep(ctx, w, h) {
        drawSpace(ctx, w, h);
        var narrow = w < 520;
        var cx = narrow ? w * 0.5 : w * 0.36;
        var cy = narrow ? h * 0.39 : h * 0.52;
        var r = Math.min(w * (narrow ? 0.32 : 0.28), h * (narrow ? 0.32 : 0.40), 145);

        // Keep Eurasia/Asia nicely centered at lon0 = 75, lat0 = 25, while the Sun rotates!
        var sunLon = ((120 - (state.bjHour - 12) * 15) % 360 + 540) % 360 - 180;
        G.geo.drawGlobe(ctx, cx, cy, r, {
          lon0: 75, lat0: 25, graticule: 15, equator: true,
          highlight: { CHN: '#f59e0b' },
          shade: { sunLon: sunLon, sunLat: 0, line: true, lineColor: '#facc15', color: 'rgba(2,8,35,0.58)' }
        });

        var cities = [
          { name: '东京', flag: '🇯🇵', lon: 135, lat: 35, off: 1, col: '#ec4899', tag: '最东·最早' },
          { name: '北京', flag: '🇨🇳', lon: 120, lat: 40, off: 0, col: '#ef4444', tag: '东八区' },
          { name: '伦敦', flag: '🇬🇧', lon: 0, lat: 51, off: -8, col: '#3b82f6', tag: '最西·最晚' }
        ];

        cities.forEach(function (c, idx) {
          var p = G.geo.orthographic(c.lon, c.lat, 75, 25);
          if (p.visible) {
            var px = cx + p.x * r, py = cy + p.y * r;
            ctx.fillStyle = c.col;
            ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
            var hh = (state.bjHour + c.off + 24) % 24;
            var lx = idx === 0 ? (px + 18) : (idx === 1 ? (px - 22) : px);
            var ly = idx === 0 ? (py + 18) : (py - 16);
            drawPill(ctx, c.name + ' ' + fmtHour(hh), lx, ly, c.col, '#fff', 11.5);
          }
        });

        // Clock cards
        if (!narrow) {
          var rx = w * 0.68, rw = w * 0.29;
          cities.forEach(function (c, idx) {
            var hh = (state.bjHour + c.off + 24) % 24;
            var isDay = hh >= 6 && hh < 18;
            var y0 = 28 + idx * ((h - 56) / 3);
            var ch = (h - 56) / 3 - 10;
            roundRect(ctx, rx, y0, rw, ch, 12);
            ctx.fillStyle = isDay ? 'rgba(254,249,195,0.16)' : 'rgba(30,41,59,0.88)'; ctx.fill();
            ctx.strokeStyle = c.col; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
            ctx.fillText(c.flag + ' ' + c.name + '（' + c.tag + '）', rx + 12, y0 + 10);
            ctx.fillStyle = '#fde047'; ctx.font = 'bold 22px ' + FONT; ctx.textBaseline = 'bottom';
            ctx.fillText((isDay ? '☀️ ' : '🌙 ') + fmtHour(hh), rx + 12, y0 + ch - 10);
          });
        } else {
          // 3 compact cards at bottom
          var cw = (w - 28) / 3, y0 = h - 76;
          cities.forEach(function (c, idx) {
            var hh = (state.bjHour + c.off + 24) % 24;
            var isDay = hh >= 6 && hh < 18;
            var x0 = 10 + idx * (cw + 4);
            roundRect(ctx, x0, y0, cw, 64, 10);
            ctx.fillStyle = 'rgba(30,41,59,0.92)'; ctx.fill();
            ctx.strokeStyle = c.col; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
            ctx.fillText(c.name, x0 + cw / 2, y0 + 8);
            ctx.fillStyle = '#fde047'; ctx.font = 'bold 15px ' + FONT; ctx.textBaseline = 'bottom';
            ctx.fillText((isDay ? '☀️' : '🌙') + fmtHour(hh), x0 + cw / 2, y0 + 56);
          });
        }

        drawPill(ctx, '东边总比西边早 · 每15°差1小时', 12, 18, 'rgba(15,23,42,0.82)', '#fde047', 12.5, 'left');
      }

      // ---- Step 4: Apparent Sun Motion (East to West) ----
      function drawSunStep(ctx, w, h) {
        var narrow = w < 520;
        var lw = narrow ? w : w * 0.48;
        var lh = narrow ? h * 0.50 : h;
        var rx = narrow ? 0 : w * 0.50;
        var ry = narrow ? h * 0.52 : 0;
        var rw = narrow ? w : w * 0.50;
        var rh = narrow ? h * 0.48 : h;

        // --- Panel 1: Space view (North Pole top-down) ---
        drawSpace(ctx, lw, lh);
        var cx = lw * 0.42, cy = lh * 0.54;
        var r = Math.min(lw * 0.25, lh * 0.30, 74);

        // Fixed Sun on the right of panel 1
        var sx = lw - 24, sy = cy;
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(sx, sy, 18, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(253,224,71,0.5)'; ctx.lineWidth = 2;
        for (var k = -1; k <= 1; k++) {
          ctx.beginPath(); ctx.moveTo(sx - 24, sy + k * 24); ctx.lineTo(cx + r + 14, sy + k * 24); ctx.stroke();
        }

        // Earth rotates counterclockwise: at 12:00 kid faces right (toward sun, angle=0)
        // At 06:00 (sunrise), kid is at angle = +PI/2 (bottom in screen coords? Wait: CCW in screen coords is decreasing angle!)
        // Check: angle = (12 - sunHour) * 15 deg.
        // At 06:00: angle = +90 deg (+PI/2, bottom of circle). Kid's tangent CCW (East) points RIGHT toward the Sun!
        // At 12:00: angle = 0 (right of circle). Kid's zenith points RIGHT toward the Sun!
        // At 18:00: angle = -90 deg (-PI/2, top of circle). Kid's West points RIGHT toward the Sun!
        var kidAng = (12 - state.sunHour) * 15 * Math.PI / 180;
        // Draw Earth (left half night, right half day)
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = '#38bdf8'; ctx.fill();
        ctx.clip();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath(); ctx.arc(cx - r * 0.2, cy - r * 0.2, r * 0.45, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(2,8,35,0.62)';
        ctx.fillRect(cx - r, cy - r, r, r * 2);
        ctx.restore();
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 2; ctx.stroke();

        // Kid on Earth's surface + East/West tangent bar
        var kx = cx + Math.cos(kidAng) * r, ky = cy + Math.sin(kidAng) * r;
        ctx.save();
        ctx.translate(kx, ky);
        ctx.rotate(kidAng + Math.PI / 2);
        // Horizon tangent line (Right = East in CCW motion? At kidAng=+PI/2, rotate by +PI: local +x points LEFT, local -x points RIGHT)
        // Let's draw East/West directly in world space for zero confusion!
        ctx.restore();
        // Unit normal outward = (cos, sin). Unit tangent CCW (East!) = (sin, -cos) in screen coords!
        var ex = Math.sin(kidAng), ey = -Math.cos(kidAng);
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(kx - ex * 26, ky - ey * 26);
        ctx.lineTo(kx + ex * 26, ky + ey * 26);
        ctx.stroke();
        // Kid dot
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(kx, ky, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#fde047'; ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('东', kx + ex * 36, ky + ey * 36);
        ctx.fillText('西', kx - ex * 36, ky - ey * 36);

        drawPill(ctx, '🌌 宇宙视角：太阳不动，地球逆时针自转', 10, 18, 'rgba(15,23,42,0.85)', '#fde047', 12, 'left');

        // --- Panel 2: Ground view (Kid's Sky) ---
        ctx.save();
        ctx.beginPath(); ctx.rect(rx, ry, rw, rh); ctx.clip();
        var t = G.util.clamp((state.sunHour - 6) / 12, 0, 1);
        var noon = Math.sin(t * Math.PI);
        var skyG = ctx.createLinearGradient(rx, ry, rx, ry + rh * 0.72);
        skyG.addColorStop(0, noon > 0.2 ? '#38bdf8' : '#1e3a8a');
        skyG.addColorStop(1, noon > 0.2 ? '#e0f2fe' : '#fb923c');
        ctx.fillStyle = skyG;
        ctx.fillRect(rx, ry, rw, rh * 0.74);

        // Ground
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(rx, ry + rh * 0.74, rw, rh * 0.26);

        // Sun arc from East (right) to West (left)
        var acx = rx + rw * 0.5, acy = ry + rh * 0.74;
        var arx = rw * 0.38, ary = rh * 0.50;
        ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(acx, acy, arx, ary, 0, Math.PI, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        var sa = -((state.sunHour - 6) / 12) * Math.PI;
        var gsx = acx + Math.cos(sa) * arx, gsy = acy + Math.sin(sa) * ary;
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(gsx, gsy, 15, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.stroke();

        // Kid standing on ground
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(acx, acy - 16, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2563eb';
        roundRect(ctx, acx - 7, acy - 9, 14, 16, 4); ctx.fill();

        drawPill(ctx, '西', rx + rw * 0.12, acy + 18, '#7c3aed', '#fff', 12.5);
        drawPill(ctx, '东', rx + rw * 0.88, acy + 18, '#ea580c', '#fff', 12.5);
        drawPill(ctx, '👀 地面视角：看到太阳东升西落', rx + 10, ry + 18, 'rgba(15,23,42,0.82)', '#fff', 12, 'left');
        ctx.restore();

        // Divider line
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
        ctx.beginPath();
        if (narrow) { ctx.moveTo(0, ry); ctx.lineTo(w, ry); }
        else { ctx.moveTo(rx, 0); ctx.lineTo(rx, h); }
        ctx.stroke();
      }

      var lastT = performance.now(), rafId = 0;
      function loop(now) {
        var dt = Math.min((now - lastT) / 1000, 0.05);
        lastT = now;
        state.time += dt;

        if (state.playing && !state.dragging) {
          if (curStep === 'dir') {
            // West-to-East rotation: lon0 DECREASES!
            state.lon0 = ((state.lon0 - dt * 26 + 540) % 360) - 180;
          } else if (curStep === 'daynight' || curStep === 'time') {
            state.bjHour = (state.bjHour + dt * 1.6) % 24;
            if (uiRefs.bjSlider) uiRefs.bjSlider.value = state.bjHour.toFixed(1);
            if (uiRefs.bjLbl) uiRefs.bjLbl.textContent = '北京时间：' + fmtHour(state.bjHour);
            updateCaption();
          } else if (curStep === 'sun') {
            state.sunHour += dt * 1.3;
            if (state.sunHour > 18.5) state.sunHour = 5.5;
            if (uiRefs.sunSlider) uiRefs.sunSlider.value = state.sunHour.toFixed(2);
            if (uiRefs.sunLbl) uiRefs.sunLbl.textContent = '当地时间：' + fmtHour(state.sunHour);
          }
        }

        var ctx = cv.ctx;
        ctx.clearRect(0, 0, cv.w, cv.h);
        if (curStep === 'dir') drawDirStep(ctx, cv.w, cv.h);
        else if (curStep === 'daynight') drawDayNightStep(ctx, cv.w, cv.h);
        else if (curStep === 'time') drawTimeStep(ctx, cv.w, cv.h);
        else drawSunStep(ctx, cv.w, cv.h);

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
