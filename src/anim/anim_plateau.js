(function () {
  var G = window.GEO;
  if (!G || !G.anims) return;

  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';

  var STEPS = [
    { id: 'climate', label: '高寒气候与强光照' },
    { id: 'sanjiangyuan', label: '三江源：中华水塔' }
  ];

  // 三江源三条大河上游轨迹
  var RIVER_CJ = [[91.1, 33.4], [94.5, 34.0], [97.2, 33.0], [99.1, 30.5], [100.5, 27.5]];
  var RIVER_HH = [[95.9, 35.0], [98.8, 34.8], [101.6, 34.2], [103.8, 36.1]];
  var RIVER_LC = [[94.5, 33.2], [96.5, 32.1], [98.2, 30.0], [99.2, 27.2]];

  function pillStyle(active, color) {
    var c = color || '#7c3aed';
    return 'border:none;border-radius:999px;padding:5px 12px;font-size:13px;font-weight:600;cursor:pointer;font-family:' + FONT + ';transition:all .15s;' +
      (active ? 'background:' + c + ';color:#fff;box-shadow:0 2px 6px rgba(0,0,0,.15);' : 'background:#eef3fa;color:#345;');
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawFlowRiver(ctx, fit, pts, color, lw, t) {
    ctx.save();
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var p = fit.project(pts[i][0], pts[i][1]);
      if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    }
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = lw * 0.42;
    ctx.setLineDash([8, 12]); ctx.lineDashOffset = -t * 40;
    ctx.stroke();
    ctx.restore();
  }

  G.anims.register('plateau', {
    title: '青藏高原',
    create: function (el, opts) {
      opts = opts || {};
      var curStep = opts.step && STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'climate';

      el.innerHTML = '';
      var root = G.util.el('div', 'an-pl-root');
      root.style.cssText = 'font-family:' + FONT + ';user-select:none;color:#1e2a3a;';

      var tabBar = G.util.el('div', 'an-pl-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);

      var stage = G.util.el('div', 'an-pl-stage');
      stage.style.cssText = 'position:relative;border-radius:14px;overflow:hidden;background:#dff0fd;border:1px solid #cde0f5;';
      root.appendChild(stage);

      var ctrlBar = G.util.el('div', 'an-pl-ctrl');
      ctrlBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px;padding:6px 10px;background:#f5f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrlBar);

      var caption = G.util.el('div', 'an-pl-cap');
      caption.style.cssText = 'margin-top:6px;padding:7px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.45;color:#3d2c00;';
      root.appendChild(caption);

      el.appendChild(root);

      var cv = G.util.canvas(stage, 0.64, 510);
      var ctx = cv.ctx;

      var state = {
        t: 0,
        playing: true,
        // climate
        alt: 4000, // 0..4500 m
        // sanjiangyuan
        ecoMode: 'good' // 'good' | 'warn'
      };

      function setCaption(txt) { caption.textContent = txt; }

      function renderTabs() {
        tabBar.innerHTML = '';
        STEPS.forEach(function (s) {
          var b = G.util.el('button', '', s.label);
          b.style.cssText = pillStyle(s.id === curStep, '#7c3aed');
          b.onclick = function () { curStep = s.id; renderTabs(); renderControls(); };
          tabBar.appendChild(b);
        });
      }

      function renderControls() {
        ctrlBar.innerHTML = '';
        if (curStep === 'climate') {
          var lbl = G.util.el('span', '', '调整海拔高度：');
          ctrlBar.appendChild(lbl);
          var rng = G.util.el('input');
          rng.type = 'range'; rng.min = '0'; rng.max = '4500'; rng.step = '100'; rng.value = String(state.alt);
          rng.style.cssText = 'width:160px;cursor:pointer;';
          var aSpan = G.util.el('strong', '', state.alt + '米');
          aSpan.style.color = '#7c3aed';
          rng.oninput = function () {
            state.alt = Number(rng.value);
            aSpan.textContent = state.alt + '米';
            updateClimateCaption();
          };
          ctrlBar.appendChild(rng);
          ctrlBar.appendChild(aSpan);

          var bLow = G.util.el('button', '', '上海(0米)');
          bLow.style.cssText = pillStyle(state.alt < 500, '#16a34a');
          bLow.onclick = function () { state.alt = 0; renderControls(); };
          ctrlBar.appendChild(bLow);

          var bHigh = G.util.el('button', '', '拉萨/青藏(4000米)');
          bHigh.style.cssText = pillStyle(state.alt >= 3600, '#7c3aed');
          bHigh.onclick = function () { state.alt = 4000; renderControls(); };
          ctrlBar.appendChild(bHigh);

          updateClimateCaption();
        } else {
          var bGood = G.util.el('button', '', '🌿 生态保护良好');
          bGood.style.cssText = pillStyle(state.ecoMode === 'good', '#16a34a');
          bGood.onclick = function () { state.ecoMode = 'good'; renderControls(); };
          ctrlBar.appendChild(bGood);

          var bWarn = G.util.el('button', '', '⚠️ 冰川退缩/湿地退化预警');
          bWarn.style.cssText = pillStyle(state.ecoMode === 'warn', '#dc2626');
          bWarn.onclick = function () { state.ecoMode = 'warn'; renderControls(); };
          ctrlBar.appendChild(bWarn);

          setCaption(state.ecoMode === 'good'
            ? '三江源位于青海省南部，是长江、黄河、澜沧江的发源地！雪山冰川融水和湖泊沼泽像巨大“蓄水池”，被誉为“中华水塔”！'
            : '若气候变暖导致冰川消融、过度放牧破坏草地和湿地，三江源涵养水源能力下降，下游大江大河将面临断流和旱涝风险！');
        }
      }

      function updateClimateCaption() {
        var temp = Math.round((28 - (state.alt / 1000) * 6) * 10) / 10;
        if (state.alt >= 3500) {
          setCaption('海拔 ' + state.alt + ' 米（青藏高原）：每升高1000米气温下降约6℃，夏季仅约 ' + temp + '℃！空气稀薄、云层少，太阳光照特别强（拉萨称“日光城”）！');
        } else if (state.alt <= 500) {
          setCaption('海拔 ' + state.alt + ' 米（同纬度长江中下游平原）：夏季炎热约 ' + temp + '℃，空气稠密湿润。拖动滑块升高到 4000 米对比！');
        } else {
          setCaption('海拔升高到 ' + state.alt + ' 米：气温已降到约 ' + temp + '℃，空气越来越稀薄，太阳辐射越来越强！');
        }
      }

      // ---- Step 1: Altitude -> Temp & Sunlight ----
      function drawClimate(w, h) {
        var frac = state.alt / 4500; // 0..1
        // Sky becomes deeper, clearer blue at higher altitude!
        var skyTopR = Math.round(G.util.lerp(135, 30, frac));
        var skyTopG = Math.round(G.util.lerp(206, 90, frac));
        var skyTopB = Math.round(G.util.lerp(250, 210, frac));
        var sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, 'rgb(' + skyTopR + ',' + skyTopG + ',' + skyTopB + ')');
        sky.addColorStop(0.75, '#e0f2fe');
        sky.addColorStop(1, '#f8fafc');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Radiant Sun (brighter & stronger rays at high altitude)
        var sunX = w * 0.78, sunY = h * 0.20;
        var rayLen = 28 + frac * 34;
        ctx.save();
        ctx.translate(sunX, sunY);
        ctx.rotate(state.t * 0.4);
        ctx.strokeStyle = 'rgba(250, 204, 21, ' + (0.45 + frac * 0.5) + ')';
        ctx.lineWidth = 3;
        for (var r = 0; r < 12; r++) {
          ctx.rotate(Math.PI / 6);
          ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(24 + rayLen * 0.6, 0); ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(sunX, sunY, 22, 0, Math.PI * 2); ctx.fill();

        // Sunbeams hitting plateau
        ctx.strokeStyle = 'rgba(253, 224, 71, ' + (0.18 + frac * 0.35) + ')';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 8]);
        ctx.lineDashOffset = -state.t * 36;
        for (var sb = -1; sb <= 1; sb++) {
          ctx.beginPath();
          ctx.moveTo(sunX - 18 + sb * 16, sunY + 24);
          ctx.lineTo(w * 0.48 + sb * 45, h * 0.76 - frac * h * 0.36);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Mountain / Plateau rising with altitude
        var baseY = h - 34;
        var platY = baseY - 26 - frac * (h * 0.42);
        ctx.beginPath();
        ctx.moveTo(0, baseY + 34);
        ctx.lineTo(0, platY + 24);
        ctx.lineTo(w * 0.18, platY);
        ctx.lineTo(w * 0.68, platY);
        ctx.lineTo(w * 0.85, baseY - 12);
        ctx.lineTo(w, baseY - 12);
        ctx.lineTo(w, baseY + 34);
        ctx.closePath();
        var pg = ctx.createLinearGradient(0, platY, 0, baseY + 34);
        pg.addColorStop(0, frac > 0.65 ? '#a78bfa' : '#4ade80');
        pg.addColorStop(1, '#78716c');
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 2; ctx.stroke();

        // Snow peaks when altitude > 3000m
        if (state.alt >= 2600) {
          ctx.fillStyle = '#fff';
          [0.24, 0.44, 0.60].forEach(function (u) {
            var px = w * u;
            ctx.beginPath();
            ctx.moveTo(px, platY - 26 * frac);
            ctx.lineTo(px - 22, platY + 2);
            ctx.lineTo(px + 22, platY + 2);
            ctx.closePath();
            ctx.fill();
          });
        }

        // Little yak / wheat indicator on plateau
        ctx.font = '24px ' + FONT; ctx.textAlign = 'center';
        ctx.fillText(state.alt >= 2800 ? '🐃' : '🌾', w * 0.38, platY - 4);
        ctx.font = 'bold 12px ' + FONT; ctx.fillStyle = '#fff';
        ctx.fillText(state.alt >= 2800 ? '青藏高原（牦牛/青稞）' : '平原农田（水稻）', w * 0.42, platY + 24);

        // Thermometer & Stats Card top-left
        var temp = Math.round((28 - (state.alt / 1000) * 6) * 10) / 10;
        var airPct = Math.round(100 - frac * 38);
        var sunStr = frac > 0.7 ? '极强（日光城）' : (frac > 0.35 ? '较强' : '一般');

        drawRoundedRect(ctx, 14, 14, w < 460 ? 196 : 230, 114, 12);
        ctx.fillStyle = 'rgba(255,255,255,0.93)'; ctx.fill();
        ctx.strokeStyle = '#c4b5fd'; ctx.lineWidth = 1.5; ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#5b21b6'; ctx.font = 'bold 14px ' + FONT;
        ctx.fillText('⛰️ 当前海拔：' + state.alt + ' 米', 24, 38);
        ctx.fillStyle = temp < 10 ? '#2563eb' : '#ea580c'; ctx.font = 'bold 15px ' + FONT;
        ctx.fillText('🌡️ 夏季气温：约 ' + temp + ' ℃', 24, 64);
        ctx.fillStyle = '#334155'; ctx.font = '12px ' + FONT;
        ctx.fillText('💨 空气含氧量：约 ' + airPct + '%', 24, 88);
        ctx.fillText('☀️ 太阳辐射：' + sunStr, 24, 110);

        // Formula bar at bottom
        ctx.fillStyle = '#1e293b'; ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'center';
        ctx.fillText('气温垂直递减规律：海拔每升高 1000 米，气温约下降 6℃（同纬度30°N对比）', w / 2, h - 10);
      }

      // ---- Step 2: Sanjiangyuan ----
      function drawSanjiangyuan(w, h) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
        var fit = G.geo.fitFlat('china', { x: 8, y: 8, w: w - 16, h: h - 16 }, [82, 26, 106, 40]);

        var isGood = state.ecoMode === 'good';
        G.geo.drawFlat(ctx, 'china', fit, {
          land: '#ece7db',
          highlight: { '青海': isGood ? '#dcfce7' : '#fef3c7', '西藏': '#e9e3f5' },
          border: 'rgba(80,80,80,0.35)',
          borderWidth: 1,
          nineDash: false
        });

        // Sanjiangyuan Reserve area ellipse in Southern Qinghai
        var pSJ = fit.project(95.2, 34.0);
        var rx = Math.abs(fit.project(99.5, 34.0)[0] - pSJ[0]);
        var ry = Math.abs(fit.project(95.2, 35.8)[1] - pSJ[1]);

        ctx.beginPath(); ctx.ellipse(pSJ[0], pSJ[1], rx, ry, -0.1, 0, Math.PI * 2);
        ctx.fillStyle = isGood ? 'rgba(34, 197, 94, 0.38)' : 'rgba(234, 179, 8, 0.42)';
        ctx.fill();
        ctx.strokeStyle = isGood ? '#16a34a' : '#dc2626';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated 3 rivers flowing out of Sanjiangyuan
        var lw = isGood ? 5.5 : 3.0;
        drawFlowRiver(ctx, fit, RIVER_CJ, '#0284c7', lw, state.t);
        drawFlowRiver(ctx, fit, RIVER_HH, '#d97706', lw, state.t);
        drawFlowRiver(ctx, fit, RIVER_LC, '#0d9488', lw, state.t);

        // Snow/glacier & wetland icons in reserve
        ctx.font = '18px ' + FONT; ctx.textAlign = 'center';
        ctx.fillText(isGood ? '🏔️ 💧 🌿' : '🏜️ ☀️ ⚠️', pSJ[0], pSJ[1] - 12);
        ctx.font = 'bold 14px ' + FONT;
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.strokeText('三江源（中华水塔）', pSJ[0], pSJ[1] + 10);
        ctx.fillStyle = isGood ? '#15803d' : '#b91c1c';
        ctx.fillText('三江源（中华水塔）', pSJ[0], pSJ[1] + 10);

        // River labels
        var rLabels = [
          { txt: '黄河源（约49%水量）', lon: 101.5, lat: 35.3, col: '#b45309' },
          { txt: '长江源（约25%水量）', lon: 99.6, lat: 30.8, col: '#0369a1' },
          { txt: '澜沧江源（约15%水量）', lon: 96.8, lat: 28.8, col: '#0f766e' }
        ];
        rLabels.forEach(function (rl) {
          var p = fit.project(rl.lon, rl.lat);
          ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'center';
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.94)';
          ctx.strokeText(rl.txt, p[0], p[1]);
          ctx.fillStyle = rl.col;
          ctx.fillText(rl.txt, p[0], p[1]);
        });

        // Top-left card
        drawRoundedRect(ctx, 12, 12, w < 460 ? 172 : 210, 56, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
        ctx.strokeStyle = isGood ? '#86efac' : '#fca5a5'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'left';
        ctx.fillStyle = isGood ? '#15803d' : '#dc2626';
        ctx.fillText(isGood ? '💧 中华水塔：水源充沛' : '⚠️ 生态退化：水量锐减', 20, 33);
        ctx.fillStyle = '#475569'; ctx.font = '12px ' + FONT;
        ctx.fillText('雪山冰川 + 湖泊沼泽 = 调蓄器', 20, 53);

        ctx.restore();
      }

      function onResize() { cv.resize(); }
      window.addEventListener('resize', onResize);

      renderTabs();
      renderControls();

      var rafId = 0, lastTs = 0;
      function frame(ts) {
        if (!lastTs) lastTs = ts;
        var dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;
        if (state.playing) state.t += dt;

        ctx.clearRect(0, 0, cv.w, cv.h);
        if (curStep === 'climate') drawClimate(cv.w, cv.h);
        else drawSanjiangyuan(cv.w, cv.h);

        rafId = requestAnimationFrame(frame);
      }
      rafId = requestAnimationFrame(frame);

      return {
        destroy: function () {
          cancelAnimationFrame(rafId);
          window.removeEventListener('resize', onResize);
        }
      };
    }
  });
})();
