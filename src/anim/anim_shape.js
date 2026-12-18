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

  // Magellan route split into two continuous segments (avoiding 180/-180 jump)
  var MAGELLAN_PTS = [
    // Segment 1: Spain -> Atlantic -> South America -> Pacific -> 180W
    { lon: -6, lat: 37, label: '1519年 西班牙起航', seg: 0 },
    { lon: -25, lat: 15, label: '横渡大西洋', seg: 0 },
    { lon: -42, lat: -22, label: '抵达南美洲东岸', seg: 0 },
    { lon: -68, lat: -53, label: '1520年 穿过麦哲伦海峡', seg: 0 },
    { lon: -100, lat: -25, label: '进入太平洋', seg: 0 },
    { lon: -145, lat: -5, label: '横渡辽阔的太平洋', seg: 0 },
    { lon: -179, lat: 10, label: '跨越国际日期变更线', seg: 0 },
    // Segment 2: 180E -> Philippines -> Indian Ocean -> Cape of Good Hope -> Spain
    { lon: 179, lat: 10, label: '继续向西航行', seg: 1 },
    { lon: 124, lat: 10, label: '1521年 抵达菲律宾群岛', seg: 1 },
    { lon: 95, lat: -10, label: '穿越印度洋', seg: 1 },
    { lon: 55, lat: -28, label: '驶向非洲南端', seg: 1 },
    { lon: 18, lat: -35, label: '1522年 绕过好望角', seg: 1 },
    { lon: -16, lat: 8, label: '沿非洲西岸北上', seg: 1 },
    { lon: -6, lat: 37, label: '1522年 返回西班牙！环球成功！', seg: 1 }
  ];

  var VEHICLES = [
    { name: '步行', icon: '🚶', speed: '5千米/时', time: '约333天（近1年）', angSpeed: 0.25 },
    { name: '高铁', icon: '🚄', speed: '300千米/时', time: '约5.5天', angSpeed: 0.75 },
    { name: '客机', icon: '✈️', speed: '800千米/时', time: '约50小时（2天）', angSpeed: 1.4 },
    { name: '空间站', icon: '🛰️', speed: '28000千米/时', time: '仅约1.5小时', angSpeed: 3.2 }
  ];

  G.anims.register('shape', {
    title: '地球的形状和大小',
    create: function (el, opts) {
      opts = opts || {};
      var STEPS = [
        { id: 'ship', label: '⛵ 海上看帆船' },
        { id: 'magellan', label: '🗺️ 麦哲伦环球航行' },
        { id: 'size', label: '📏 地球有多大' }
      ];
      var curStep = 'ship';
      for (var i = 0; i < STEPS.length; i++) {
        if (STEPS[i].id === opts.step) curStep = opts.step;
      }

      el.innerHTML = '';
      var style = document.createElement('style');
      style.textContent =
        '.an-shape-wrap{font-family:' + FONT + ';color:#1e293b;user-select:none;}' +
        '.an-shape-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;}' +
        '.an-shape-tab{border:none;border-radius:999px;padding:6px 13px;font-size:13px;font-weight:700;cursor:pointer;background:#e2e8f0;color:#334155;transition:all .15s;font-family:inherit;}' +
        '.an-shape-tab.active{background:#0284c7;color:#fff;box-shadow:0 2px 8px rgba(2,132,199,.35);}' +
        '.an-shape-stage{border-radius:14px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,.15);background:#0f172a;}' +
        '.an-shape-cap{margin-top:8px;padding:8px 12px;border-radius:10px;background:#f0f9ff;border:1px solid #bae6fd;font-size:13.5px;line-height:1.45;color:#0c4a6e;font-weight:600;}' +
        '.an-shape-ctrl{margin-top:8px;padding:8px 12px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:13px;}' +
        '.an-shape-btn{border:none;border-radius:8px;padding:6px 11px;font-size:13px;font-weight:700;cursor:pointer;background:#0284c7;color:#fff;font-family:inherit;}' +
        '.an-shape-btn.sec{background:#e2e8f0;color:#334155;}' +
        '.an-shape-btn.sec.on{background:#f59e0b;color:#fff;}' +
        '.an-shape-slider{flex:1;min-width:110px;accent-color:#0284c7;cursor:pointer;}';
      el.appendChild(style);

      var wrap = G.util.el('div', 'an-shape-wrap');
      var tabsEl = G.util.el('div', 'an-shape-tabs');
      var stageEl = G.util.el('div', 'an-shape-stage');
      var capEl = G.util.el('div', 'an-shape-cap');
      var ctrlEl = G.util.el('div', 'an-shape-ctrl');
      wrap.appendChild(tabsEl);
      wrap.appendChild(stageEl);
      wrap.appendChild(capEl);
      wrap.appendChild(ctrlEl);
      el.appendChild(wrap);

      var cv = G.util.canvas(stageEl, 0.58, 460);
      function doResize() {
        var w = stageEl.clientWidth || 600;
        var aspect = w < 480 ? 0.85 : 0.58;
        var h = Math.min(Math.max(w * aspect, 280), 460);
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
        // step 1: ship
        shipPos: 0.72, // 1 = far away, 0 = near shore
        shipPlaying: true,
        flatMode: false,
        // step 2: magellan
        magProg: 0.45, // 0..1
        magPlaying: true,
        // step 3: size
        vehicleIdx: 2, // plane
        orbitAng: 0,
        sizePlaying: true
      };

      var tabBtns = {};
      STEPS.forEach(function (s) {
        var b = G.util.el('button', 'an-shape-tab', s.label);
        b.onclick = function () { setStep(s.id); };
        tabsEl.appendChild(b);
        tabBtns[s.id] = b;
      });

      var uiRefs = {};
      function buildControls() {
        ctrlEl.innerHTML = '';
        uiRefs = {};
        if (curStep === 'ship') {
          var playBtn = G.util.el('button', 'an-shape-btn', state.shipPlaying ? '⏸ 暂停' : '▶ 播放');
          playBtn.onclick = function () {
            state.shipPlaying = !state.shipPlaying;
            playBtn.textContent = state.shipPlaying ? '⏸ 暂停' : '▶ 播放';
          };
          var lbl = G.util.el('span', '', '帆船距离：远 ↔ 近');
          lbl.style.fontWeight = '700';
          var sl = document.createElement('input');
          sl.type = 'range'; sl.min = 0.08; sl.max = 0.96; sl.step = 0.01; sl.value = state.shipPos;
          sl.className = 'an-shape-slider';
          sl.oninput = function () {
            state.shipPos = parseFloat(sl.value);
            state.shipPlaying = false;
            playBtn.textContent = '▶ 播放';
            updateCaption();
          };
          var modeBtn = G.util.el('button', 'an-shape-btn sec' + (state.flatMode ? ' on' : ''), state.flatMode ? '📐 当前：假设平海面' : '🌍 当前：真实球形海面');
          modeBtn.onclick = function () {
            state.flatMode = !state.flatMode;
            modeBtn.className = 'an-shape-btn sec' + (state.flatMode ? ' on' : '');
            modeBtn.textContent = state.flatMode ? '📐 当前：假设平海面' : '🌍 当前：真实球形海面';
            updateCaption();
          };
          ctrlEl.appendChild(playBtn);
          ctrlEl.appendChild(lbl);
          ctrlEl.appendChild(sl);
          ctrlEl.appendChild(modeBtn);
          uiRefs.shipSlider = sl;
        } else if (curStep === 'magellan') {
          var playBtn2 = G.util.el('button', 'an-shape-btn', state.magPlaying ? '⏸ 暂停' : '▶ 播放');
          playBtn2.onclick = function () {
            state.magPlaying = !state.magPlaying;
            playBtn2.textContent = state.magPlaying ? '⏸ 暂停' : '▶ 播放';
          };
          var lbl2 = G.util.el('span', '', '航行进度');
          lbl2.style.fontWeight = '700';
          var sl2 = document.createElement('input');
          sl2.type = 'range'; sl2.min = 0; sl2.max = 1; sl2.step = 0.005; sl2.value = state.magProg;
          sl2.className = 'an-shape-slider';
          sl2.oninput = function () {
            state.magProg = parseFloat(sl2.value);
            state.magPlaying = false;
            playBtn2.textContent = '▶ 播放';
            updateCaption();
          };
          ctrlEl.appendChild(playBtn2);
          ctrlEl.appendChild(lbl2);
          ctrlEl.appendChild(sl2);
          uiRefs.magSlider = sl2;
        } else {
          var lbl3 = G.util.el('span', '', '绕赤道一圈（4万千米）比一比：');
          lbl3.style.fontWeight = '700';
          ctrlEl.appendChild(lbl3);
          var vBtns = [];
          VEHICLES.forEach(function (v, idx) {
            var b = G.util.el('button', 'an-shape-btn sec' + (state.vehicleIdx === idx ? ' on' : ''), v.icon + ' ' + v.name);
            b.onclick = function () {
              state.vehicleIdx = idx;
              vBtns.forEach(function (x, j) { x.className = 'an-shape-btn sec' + (j === idx ? ' on' : ''); });
              updateCaption();
            };
            vBtns.push(b);
            ctrlEl.appendChild(b);
          });
        }
      }

      function getMagellanInfo(prog) {
        var idx = Math.min(MAGELLAN_PTS.length - 1, Math.floor(prog * (MAGELLAN_PTS.length - 1)));
        return MAGELLAN_PTS[idx].label;
      }

      function updateCaption() {
        if (curStep === 'ship') {
          if (state.flatMode) {
            capEl.textContent = '📐 如果地球是平的：远处的船会同时看到船身和桅杆（只是变小），这与现实不符！';
          } else {
            capEl.textContent = '⛵ 因为地球是球体、海面是弧形的：远处驶来的帆船总是先露出桅杆，慢慢才看到船身！';
          }
        } else if (curStep === 'magellan') {
          capEl.textContent = '🗺️ 麦哲伦船队（1519–1522）一直向西航行回到原点，首次实证地球是球体！当前：' + getMagellanInfo(state.magProg);
        } else {
          var v = VEHICLES[state.vehicleIdx];
          capEl.textContent = '📏 地球平均半径 6371 千米，赤道周长约 4 万千米，表面积约 5.1 亿平方千米。坐' + v.name + '绕赤道一圈要 ' + v.time + '！';
        }
      }

      function setStep(id) {
        curStep = id;
        STEPS.forEach(function (s) {
          tabBtns[s.id].className = 'an-shape-tab' + (s.id === id ? ' active' : '');
        });
        buildControls();
        updateCaption();
      }
      setStep(curStep);

      function drawBoat(ctx, scale) {
        ctx.save();
        ctx.scale(scale, scale);
        // Hull
        ctx.fillStyle = '#92400e';
        ctx.beginPath();
        ctx.moveTo(-22, -12); ctx.lineTo(22, -12); ctx.lineTo(15, 0); ctx.lineTo(-15, 0); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.5; ctx.stroke();
        // Mast
        ctx.strokeStyle = '#451a03'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -56); ctx.stroke();
        // Sail
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(2, -52); ctx.lineTo(22, -20); ctx.lineTo(2, -16); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath(); ctx.moveTo(-2, -48); ctx.lineTo(-17, -20); ctx.lineTo(-2, -16); ctx.closePath(); ctx.fill();
        // Top red flag
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.moveTo(0, -56); ctx.lineTo(-14, -52); ctx.lineTo(0, -48); ctx.closePath(); ctx.fill();
        ctx.restore();
      }

      // ---- Step 1: Ship on Curved vs Flat Sea ----
      function drawShipStep(ctx, w, h) {
        // Sky
        var sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
        sky.addColorStop(0, '#38bdf8');
        sky.addColorStop(1, '#e0f2fe');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Clouds
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath(); ctx.arc(w * 0.28, h * 0.16, 16, 0, Math.PI * 2); ctx.arc(w * 0.28 + 18, h * 0.14, 20, 0, Math.PI * 2); ctx.arc(w * 0.28 + 36, h * 0.16, 14, 0, Math.PI * 2); ctx.fill();

        var earthR = Math.max(w, h) * 0.92;
        var ecx = w * 0.42, ecy = h * 0.68 + earthR;

        // Observer position near left side of arc
        var obsAng = -Math.PI / 2 - 0.30; // angle on circle
        var obsX, obsY;
        var shipX, shipY, shipTilt = 0, hiddenFrac = 0;

        if (!state.flatMode) {
          obsX = ecx + Math.cos(obsAng) * earthR;
          obsY = ecy + Math.sin(obsAng) * earthR;
          var shipAng = -Math.PI / 2 - 0.16 + state.shipPos * 0.56;
          shipX = ecx + Math.cos(shipAng) * earthR;
          shipY = ecy + Math.sin(shipAng) * earthR;
          shipTilt = shipAng + Math.PI / 2;

          // Eye point slightly above shore
          var eyeX = obsX + Math.cos(obsAng) * 26;
          var eyeY = obsY + Math.sin(obsAng) * 26;

          // Draw ship BEFORE sea? No, sea is below ship, ship sits ON circle surface
          // Draw ship first or after? After sea so it's visible on the arc!
          // Ocean dome
          var seaG = ctx.createRadialGradient(ecx, ecy - earthR, 20, ecx, ecy, earthR + 40);
          seaG.addColorStop(0, '#0ea5e9');
          seaG.addColorStop(1, '#0369a1');
          ctx.fillStyle = seaG;
          ctx.beginPath(); ctx.arc(ecx, ecy, earthR, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 3; ctx.stroke();

          // Draw boat on curved surface
          ctx.save();
          ctx.translate(shipX, shipY);
          ctx.rotate(shipTilt);
          drawBoat(ctx, w < 480 ? 0.78 : 0.95);
          ctx.restore();

          // Tangent line of sight from eye across horizon
          var distEye = Math.hypot(eyeX - ecx, eyeY - ecy);
          var tanAlpha = Math.acos(earthR / distEye);
          var horAng = obsAng + tanAlpha;
          var horX = ecx + Math.cos(horAng) * earthR;
          var horY = ecy + Math.sin(horAng) * earthR;
          var dx = horX - eyeX, dy = horY - eyeY;
          var len = Math.hypot(dx, dy) || 1;
          var rayEndX = eyeX + (dx / len) * (w * 0.9);
          var rayEndY = eyeY + (dy / len) * (w * 0.9);

          ctx.save();
          ctx.setLineDash([7, 5]);
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(eyeX, eyeY); ctx.lineTo(rayEndX, rayEndY); ctx.stroke();
          ctx.restore();
          drawPill(ctx, '视线（海平面挡住船身）', (eyeX + rayEndX) * 0.48, (eyeY + rayEndY) * 0.48 - 18, 'rgba(220,38,38,0.88)', '#fff', 12);

          // Compute how much of the boat is hidden below the tangent ray
          // Boat goes from (shipX, shipY) to mast top along shipAng
          hiddenFrac = G.util.clamp((state.shipPos - 0.25) / 0.70, 0, 0.88);
        } else {
          // Flat ocean
          var seaY = h * 0.72;
          obsX = w * 0.14; obsY = seaY;
          shipX = w * (0.28 + state.shipPos * 0.62);
          shipY = seaY;

          ctx.fillStyle = '#0284c7';
          ctx.fillRect(0, seaY, w, h - seaY);
          ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(0, seaY); ctx.lineTo(w, seaY); ctx.stroke();

          ctx.save();
          ctx.translate(shipX, shipY);
          drawBoat(ctx, w < 480 ? 0.78 : 0.95);
          ctx.restore();

          // Flat line of sight
          ctx.save();
          ctx.setLineDash([7, 5]);
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(obsX + 8, obsY - 26); ctx.lineTo(shipX, shipY - 4); ctx.stroke();
          ctx.restore();
          hiddenFrac = 0;
        }

        // Observer little shore + kid
        ctx.save();
        ctx.translate(obsX, obsY);
        ctx.fillStyle = '#65a30d';
        ctx.beginPath(); ctx.arc(0, 8, 22, Math.PI, Math.PI * 2); ctx.fill();
        // Kid silhouette
        ctx.fillStyle = '#f97316';
        roundRect(ctx, -6, -22, 12, 16, 4); ctx.fill();
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath(); ctx.arc(0, -28, 7, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        drawPill(ctx, '👀 岸边观察者', obsX + 16, obsY + 26, 'rgba(15,23,42,0.78)', '#fff', 12);

        // Top-right Telescope View inset!
        var bw = w < 480 ? 132 : 162, bh = w < 480 ? 104 : 122;
        var bx = w - bw - 12, by = 12;
        roundRect(ctx, bx, by, bw, bh, 12);
        ctx.fillStyle = '#e0f2fe'; ctx.fill();
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3; ctx.stroke();

        // Clip inside telescope box
        ctx.save();
        roundRect(ctx, bx + 2, by + 2, bw - 4, bh - 4, 10);
        ctx.clip();
        var horY = by + bh * 0.66;
        // Boat inside telescope (sinks down by hiddenFrac * boatHeight)
        var tScale = (0.55 + (1 - state.shipPos) * 0.45) * (w < 480 ? 0.85 : 1.0);
        var sinkPx = hiddenFrac * 56 * tScale;
        ctx.save();
        ctx.translate(bx + bw * 0.5, horY + sinkPx);
        drawBoat(ctx, tScale);
        ctx.restore();
        // Sea covers anything below horizon
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(bx, horY, bw, bh - (horY - by));
        ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(bx, horY); ctx.lineTo(bx + bw, horY); ctx.stroke();
        ctx.restore();

        // Label on telescope box
        var viewMsg = state.flatMode ? '🔭 看到整艘船'
          : (hiddenFrac > 0.55 ? '🔭 只看到桅杆顶！' : (hiddenFrac > 0.15 ? '🔭 桅杆和帆出现！' : '🔭 船身全看到了！'));
        drawPill(ctx, viewMsg, bx + bw / 2, by + bh - 14, 'rgba(15,23,42,0.85)', '#fde047', 12);
      }

      // ---- Step 2: Magellan Circumnavigation ----
      function drawMagellanStep(ctx, w, h) {
        // Ocean background
        var og = ctx.createLinearGradient(0, 0, 0, h);
        og.addColorStop(0, '#bae6fd');
        og.addColorStop(1, '#7dd3fc');
        ctx.fillStyle = og;
        ctx.fillRect(0, 0, w, h);

        var pad = 16;
        var fit = G.geo.fitFlat('world', { x: pad, y: 34, w: w - pad * 2, h: h - 54 });
        G.geo.drawFlat(ctx, 'world', fit, { land: '#a7f3d0', border: '#64748b', borderWidth: 0.6 });

        // Draw faint full dashed route (split by segment)
        function drawRoute(maxIdxFrac, color, width, dashed) {
          ctx.save();
          if (dashed) ctx.setLineDash([5, 5]);
          ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          var totalSteps = MAGELLAN_PTS.length - 1;
          var target = maxIdxFrac * totalSteps;
          for (var i = 0; i < totalSteps; i++) {
            var a = MAGELLAN_PTS[i], b = MAGELLAN_PTS[i + 1];
            if (a.seg !== b.seg) continue; // skip antimeridian jump
            if (i >= target) break;
            var frac = Math.min(1, target - i);
            var lon = a.lon + (b.lon - a.lon) * frac;
            var lat = a.lat + (b.lat - a.lat) * frac;
            var p0 = fit.project(a.lon, a.lat);
            var p1 = fit.project(lon, lat);
            ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
          }
          ctx.restore();
        }
        drawRoute(1, 'rgba(220,38,38,0.28)', 2.5, true);
        drawRoute(state.magProg, '#dc2626', 3.5, false);

        // Start/End marker: Spain
        var sp = fit.project(-6, 37);
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath(); ctx.arc(sp[0], sp[1], 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        drawPill(ctx, '🚩 西班牙(起终点)', sp[0], sp[1] - 16, 'rgba(180,83,9,0.9)', '#fff', 12);

        // Current ship position
        var totalSteps = MAGELLAN_PTS.length - 1;
        var posF = state.magProg * totalSteps;
        var idx = Math.min(totalSteps - 1, Math.floor(posF));
        var frac = posF - idx;
        var pA = MAGELLAN_PTS[idx], pB = MAGELLAN_PTS[idx + 1];
        var curLon = pA.seg === pB.seg ? pA.lon + (pB.lon - pA.lon) * frac : pB.lon;
        var curLat = pA.seg === pB.seg ? pA.lat + (pB.lat - pA.lat) * frac : pB.lat;
        var curP = fit.project(curLon, curLat);

        // Ship badge
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(curP[0], curP[1], 14, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.font = '16px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('⛵', curP[0], curP[1] + 1);

        // Ocean labels
        var oceans = [
          { n: '大西洋', lon: -32, lat: 24 },
          { n: '太平洋', lon: -140, lat: 0 },
          { n: '印度洋', lon: 78, lat: -18 }
        ];
        ctx.font = 'bold 12.5px ' + FONT; ctx.fillStyle = '#0369a1'; ctx.textAlign = 'center';
        oceans.forEach(function (oc) {
          var pt = fit.project(oc.lon, oc.lat);
          ctx.fillText(oc.n, pt[0], pt[1]);
        });

        drawPill(ctx, '🧭 方向：一直向西 → 回到起点！', 12, 18, 'rgba(15,23,42,0.82)', '#fff', 12.5, 'left');
        drawPill(ctx, getMagellanInfo(state.magProg), w - 12, 18, 'rgba(220,38,38,0.9)', '#fff', 12.5, 'right');
      }

      // ---- Step 3: Earth Size ----
      function drawSizeStep(ctx, w, h) {
        // Space gradient
        var bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
        bg.addColorStop(0, '#1e293b');
        bg.addColorStop(1, '#020617');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        var narrow = w < 500;
        var cx = narrow ? w * 0.5 : w * 0.38;
        var cy = narrow ? h * 0.44 : h * 0.52;
        var r = Math.min(w * (narrow ? 0.30 : 0.25), h * 0.36, 138);

        // Draw real Earth globe
        G.geo.drawGlobe(ctx, cx, cy, r, {
          lon0: (state.time * 16) % 360 - 180,
          lat0: 14,
          graticule: 30,
          equator: true,
          equatorColor: '#facc15'
        });

        // Radius line from center to rim
        ctx.save();
        ctx.strokeStyle = '#f97316'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * 0.76, cy - r * 0.65); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
        drawPill(ctx, '平均半径 6371 千米', cx + r * 0.42, cy - r * 0.78, 'rgba(234,88,12,0.92)', '#fff', 12.5);
        ctx.restore();

        // Animated vehicle orbiting along equator ellipse
        var eqRx = r * 1.14, eqRy = r * 0.30;
        ctx.save();
        ctx.strokeStyle = 'rgba(250,204,21,0.55)'; ctx.setLineDash([5, 4]); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.08, eqRx, eqRy, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        var vx = cx + Math.cos(state.orbitAng) * eqRx;
        var vy = cy + r * 0.08 + Math.sin(state.orbitAng) * eqRy;
        var veh = VEHICLES[state.vehicleIdx];
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(vx, vy, 15, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.font = '16px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(veh.icon, vx, vy + 1);

        drawPill(ctx, '赤道周长约 4 万千米', cx, cy + r + 18, 'rgba(202,138,4,0.92)', '#fff', 13);

        // Fact cards (right side on desktop, bottom bar on narrow)
        if (!narrow) {
          var fx = w * 0.68, fw = w * 0.28;
          var cards = [
            { t: '📏 平均半径', v: '6371 千米', c: '#ea580c' },
            { t: '⭕ 赤道周长', v: '约 4 万千米', c: '#ca8a04' },
            { t: '🌍 表面积', v: '约 5.1 亿平方千米', c: '#0284c7' },
            { t: veh.icon + ' ' + veh.name + '绕赤道', v: veh.time, c: '#16a34a' }
          ];
          cards.forEach(function (cd, idx) {
            var y0 = 36 + idx * ((h - 72) / 4);
            var ch = (h - 72) / 4 - 10;
            roundRect(ctx, fx, y0, fw, ch, 12);
            ctx.fillStyle = 'rgba(30,41,59,0.88)'; ctx.fill();
            ctx.strokeStyle = cd.c; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 12.5px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
            ctx.fillText(cd.t, fx + 12, y0 + 10);
            ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px ' + FONT; ctx.textBaseline = 'bottom';
            ctx.fillText(cd.v, fx + 12, y0 + ch - 10);
          });
        } else {
          drawPill(ctx, '🌍 表面积约5.1亿km²  |  ' + veh.icon + veh.name + '绕赤道:' + veh.time, w * 0.5, h - 18, 'rgba(30,41,59,0.92)', '#fde047', 12);
        }
      }

      var lastT = performance.now(), rafId = 0;
      function loop(now) {
        var dt = Math.min((now - lastT) / 1000, 0.05);
        lastT = now;
        state.time += dt;

        if (curStep === 'ship' && state.shipPlaying) {
          state.shipPos -= dt * 0.14;
          if (state.shipPos < 0.08) state.shipPos = 0.96;
          if (uiRefs.shipSlider) uiRefs.shipSlider.value = state.shipPos.toFixed(2);
        } else if (curStep === 'magellan' && state.magPlaying) {
          state.magProg += dt * 0.085;
          if (state.magProg > 1) state.magProg = 0;
          if (uiRefs.magSlider) uiRefs.magSlider.value = state.magProg.toFixed(3);
          updateCaption();
        } else if (curStep === 'size' && state.sizePlaying) {
          state.orbitAng += dt * VEHICLES[state.vehicleIdx].angSpeed;
        }

        var ctx = cv.ctx;
        ctx.clearRect(0, 0, cv.w, cv.h);
        if (curStep === 'ship') drawShipStep(ctx, cv.w, cv.h);
        else if (curStep === 'magellan') drawMagellanStep(ctx, cv.w, cv.h);
        else drawSizeStep(ctx, cv.w, cv.h);

        rafId = requestAnimationFrame(loop);
      }
      rafId = requestAnimationFrame(loop);

      window.addEventListener('resize', doResize);
      return {
        destroy: function () {
          cancelAnimationFrame(rafId);
          window.removeEventListener('resize', doResize);
          el.innerHTML = '';
        }
      };
    }
  });
})();
