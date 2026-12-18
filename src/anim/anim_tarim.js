(function () {
  var G = window.GEO;
  if (!G || !G.anims) return;

  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';

  var STEPS = [
    { id: 'oasis', label: '绿洲分布与坎儿井' },
    { id: 'oil', label: '西气东输工程' }
  ];

  var TARIM_RIVER = [[76.2, 39.5], [79.5, 40.5], [82.8, 41.2], [86.0, 41.1], [88.3, 39.6]];
  var OASES = [
    { name: '喀什', lon: 76.0, lat: 39.5, desc: '西部边陲绿洲重镇，依托帕米尔高原和天山融水。' },
    { name: '阿克苏', lon: 80.3, lat: 41.2, desc: '天山南麓绿洲，盛产著名的冰糖心苹果！' },
    { name: '库尔勒', lon: 86.1, lat: 41.7, desc: '绿洲城市，塔里木油田基地，盛产香梨。' },
    { name: '轮南', lon: 84.2, lat: 41.3, desc: '西气东输一线起点，地下蕴藏丰富的石油天然气！' },
    { name: '和田', lon: 79.9, lat: 37.1, desc: '昆仑山北麓绿洲，依托昆仑山冰雪融水，盛产和田玉。' },
    { name: '且末', lon: 85.5, lat: 38.1, desc: '沙漠边缘绿洲，公路和城镇沿盆地边缘呈环状分布！' }
  ];

  // 西气东输一线：轮南 -> 吐鲁番 -> 河西走廊 -> 靖边 -> 郑州 -> 南京 -> 上海
  var GAS_LINE1 = [
    [84.2, 41.3], [89.2, 42.9], [95.0, 40.2], [100.4, 38.9], [108.8, 37.6],
    [113.6, 34.8], [118.8, 32.1], [121.5, 31.2]
  ];
  // 西气东输二线：霍尔果斯 -> 乌鲁木齐 -> 嘉峪关 -> 西安 -> 武汉 -> 南昌 -> 广州
  var GAS_LINE2 = [
    [80.4, 44.2], [87.6, 43.8], [98.3, 39.8], [105.0, 36.2], [108.9, 34.3],
    [114.3, 30.6], [115.9, 28.7], [113.3, 23.1]
  ];

  function pillStyle(active, color) {
    var c = color || '#d97706';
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

  function drawFlowLine(ctx, fit, pts, color, lw, t, active) {
    ctx.save();
    ctx.globalAlpha = active ? 1 : 0.2;
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var p = fit.project(pts[i][0], pts[i][1]);
      if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = active ? lw : 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    if (active) {
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = lw * 0.45;
      ctx.setLineDash([8, 12]);
      ctx.lineDashOffset = -t * 46;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  G.anims.register('tarim', {
    title: '塔里木盆地',
    create: function (el, opts) {
      opts = opts || {};
      var curStep = opts.step && STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'oasis';

      el.innerHTML = '';
      var root = G.util.el('div', 'an-tm-root');
      root.style.cssText = 'font-family:' + FONT + ';user-select:none;color:#1e2a3a;';

      var tabBar = G.util.el('div', 'an-tm-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);

      var stage = G.util.el('div', 'an-tm-stage');
      stage.style.cssText = 'position:relative;border-radius:14px;overflow:hidden;background:#f5efe0;border:1px solid #e0d5be;';
      root.appendChild(stage);

      var ctrlBar = G.util.el('div', 'an-tm-ctrl');
      ctrlBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px;padding:6px 10px;background:#f5f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrlBar);

      var caption = G.util.el('div', 'an-tm-cap');
      caption.style.cssText = 'margin-top:6px;padding:7px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.45;color:#3d2c00;';
      root.appendChild(caption);

      el.appendChild(root);

      var cv = G.util.canvas(stage, 0.64, 510);
      var ctx = cv.ctx;

      var state = {
        t: 0,
        playing: true,
        oasisView: 'karez', // 'map' | 'karez'
        selOasis: OASES[0],
        temp: 38, // 20..45 C for karez evaporation demo
        gasLine: 'all', // 'all' | 'line1' | 'line2'
        mapFit: null
      };

      function setCaption(txt) { caption.textContent = txt; }

      function renderTabs() {
        tabBar.innerHTML = '';
        STEPS.forEach(function (s) {
          var b = G.util.el('button', '', s.label);
          b.style.cssText = pillStyle(s.id === curStep, '#d97706');
          b.onclick = function () { curStep = s.id; renderTabs(); renderControls(); };
          tabBar.appendChild(b);
        });
      }

      function renderControls() {
        ctrlBar.innerHTML = '';
        if (curStep === 'oasis') {
          var bMap = G.util.el('button', '', '🗺️ 盆地绿洲环状分布');
          bMap.style.cssText = pillStyle(state.oasisView === 'map', '#16a34a');
          bMap.onclick = function () { state.oasisView = 'map'; renderControls(); };
          ctrlBar.appendChild(bMap);

          var bKz = G.util.el('button', '', '💧 坎儿井剖面动画');
          bKz.style.cssText = pillStyle(state.oasisView === 'karez', '#0284c7');
          bKz.onclick = function () { state.oasisView = 'karez'; renderControls(); };
          ctrlBar.appendChild(bKz);

          if (state.oasisView === 'karez') {
            var lbl = G.util.el('span', '', '地表气温：');
            ctrlBar.appendChild(lbl);
            var rng = G.util.el('input');
            rng.type = 'range'; rng.min = '20'; rng.max = '45'; rng.value = String(state.temp);
            rng.style.cssText = 'width:110px;cursor:pointer;';
            var tSpan = G.util.el('strong', '', state.temp + '℃');
            tSpan.style.color = '#ea580c';
            rng.oninput = function () { state.temp = Number(rng.value); tSpan.textContent = state.temp + '℃'; };
            ctrlBar.appendChild(rng);
            ctrlBar.appendChild(tSpan);

            setCaption('坎儿井的智慧：利用高山冰雪融水，在地下修建【暗渠】输水，大大减少烈日下的水分蒸发，清泉流向绿洲农田！');
          } else {
            setCaption('塔里木盆地气候干旱，绿洲、城镇和交通线沿山麓水源和塔里木河呈【环状】分布！（点击绿洲城市查看详情：当前【' + state.selOasis.name + '】' + state.selOasis.desc + '）');
          }
        } else {
          var optsG = [
            { id: 'all', label: '全部管线', col: '#d97706', desc: '西气东输把西部丰富的天然气输送到能源短缺的东部，实现“东西双赢”：西部资源变经济优势，东部缓解能源短缺、改善大气环境！' },
            { id: 'line1', label: '一线（轮南→上海）', col: '#e11d48', desc: '西气东输一线：西起新疆塔里木盆地轮南油气田，东至上海，全长约4000千米！' },
            { id: 'line2', label: '二线（霍尔果斯→广州）', col: '#2563eb', desc: '西气东输二线：从新疆霍尔果斯口岸入境（中亚天然气），南下直达广州！' }
          ];
          optsG.forEach(function (g) {
            var b = G.util.el('button', '', g.label);
            b.style.cssText = pillStyle(state.gasLine === g.id, g.col);
            b.onclick = function () { state.gasLine = g.id; renderControls(); };
            ctrlBar.appendChild(b);
          });
          var pBtn = G.util.el('button', '', state.playing ? '⏸ 暂停' : '▶ 播放');
          pBtn.style.cssText = pillStyle(false);
          pBtn.onclick = function () { state.playing = !state.playing; renderControls(); };
          ctrlBar.appendChild(pBtn);

          var curG = optsG.filter(function (x) { return x.id === state.gasLine; })[0];
          setCaption(curG.desc);
        }
      }

      // ---- Draw Tarim Basin Map ----
      function drawOasisMap(w, h) {
        ctx.fillStyle = '#ede3cc';
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
        var fit = G.geo.fitFlat('china', { x: 8, y: 8, w: w - 16, h: h - 16 }, [73, 35, 95, 45.5]);
        state.mapFit = fit;

        G.geo.drawFlat(ctx, 'china', fit, {
          land: '#f3e5c3',
          highlight: { '新疆': '#f7e6ba' },
          border: 'rgba(120,100,70,0.35)',
          borderWidth: 1,
          nineDash: false
        });

        // Taklamakan Desert ellipse
        var pD = fit.project(83.2, 39.2);
        var rx = Math.abs(fit.project(89.5, 39.2)[0] - pD[0]);
        var ry = Math.abs(fit.project(83.2, 41.0)[1] - pD[1]);
        ctx.beginPath(); ctx.ellipse(pD[0], pD[1], rx, ry, -0.06, 0, Math.PI * 2);
        ctx.fillStyle = '#f59e0b';
        ctx.globalAlpha = 0.62;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]);

        // Tianshan & Kunlun labels
        var pTS = fit.project(84, 43.2), pKL = fit.project(82.5, 36.2);
        ctx.font = 'bold 14px ' + FONT; ctx.textAlign = 'center';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.strokeText('▲ 天山山脉（冰雪融水） ▲', pTS[0], pTS[1]);
        ctx.fillStyle = '#78350f'; ctx.fillText('▲ 天山山脉（冰雪融水） ▲', pTS[0], pTS[1]);
        ctx.strokeText('▲ 昆仑山脉（冰雪融水） ▲', pKL[0], pKL[1]);
        ctx.fillText('▲ 昆仑山脉（冰雪融水） ▲', pKL[0], pKL[1]);

        ctx.fillStyle = '#92400e'; ctx.font = 'bold 15px ' + FONT;
        ctx.fillText('塔克拉玛干沙漠', pD[0], pD[1] + 5);

        // Tarim River flowing
        drawFlowLine(ctx, fit, TARIM_RIVER, '#0284c7', 4.5, state.t, true);
        var pTR = fit.project(83.2, 41.6);
        ctx.font = 'bold 12px ' + FONT; ctx.fillStyle = '#0369a1';
        ctx.fillText('塔里木河', pTR[0], pTR[1] - 6);

        // Ring highway connecting oases
        var ringPts = [[76.0, 39.5], [80.3, 41.2], [84.2, 41.3], [86.1, 41.7], [87.5, 40.0], [85.5, 38.1], [79.9, 37.1], [76.0, 39.5]];
        ctx.beginPath();
        ringPts.forEach(function (pt, idx) {
          var q = fit.project(pt[0], pt[1]);
          if (idx === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
        });
        ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 2.2; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);

        // Oasis cities
        OASES.forEach(function (o) {
          var p = fit.project(o.lon, o.lat);
          var isSel = state.selOasis && state.selOasis.name === o.name;
          ctx.beginPath(); ctx.arc(p[0], p[1], isSel ? 9 : 7, 0, Math.PI * 2);
          ctx.fillStyle = '#22c55e'; ctx.fill();
          ctx.strokeStyle = isSel ? '#dc2626' : '#fff'; ctx.lineWidth = 2.5; ctx.stroke();

          ctx.font = (isSel ? 'bold 13px ' : 'bold 12px ') + FONT;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
          ctx.strokeText(o.name, p[0], p[1] - 12);
          ctx.fillStyle = isSel ? '#b91c1c' : '#14532d';
          ctx.fillText(o.name, p[0], p[1] - 12);
        });
        ctx.restore();
      }

      // ---- Draw Karez Cross-section ----
      function drawKarez(w, h) {
        var sky = ctx.createLinearGradient(0, 0, 0, h * 0.45);
        sky.addColorStop(0, '#bae6fd');
        sky.addColorStop(1, '#fef9c3');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Hot Sun
        var sunX = w * 0.56, sunY = 42;
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath(); ctx.arc(sunX, sunY, 20, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b45309'; ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText('烈日高温 ' + state.temp + '℃（蒸发极强！）', sunX + 26, sunY + 5);

        // Snow mountain on left -> Gobi slope -> Oasis farmland on right
        var yTop = h * 0.20, yMid = h * 0.54, yLow = h * 0.72;
        var xMtn = w * 0.24, xOut = w * 0.72;

        // Ground layers
        ctx.beginPath();
        ctx.moveTo(0, yTop);
        ctx.lineTo(xMtn, yMid);
        ctx.lineTo(xOut, yLow);
        ctx.lineTo(w, yLow);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        var gg = ctx.createLinearGradient(0, yTop, 0, h);
        gg.addColorStop(0, '#a8a29e');
        gg.addColorStop(0.5, '#d6b482');
        gg.addColorStop(1, '#a16207');
        ctx.fillStyle = gg;
        ctx.fill();

        // Snow cap on mountain
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.moveTo(0, yTop);
        ctx.lineTo(xMtn * 0.55, G.util.lerp(yTop, yMid, 0.55));
        ctx.lineTo(xMtn * 0.35, G.util.lerp(yTop, yMid, 0.65));
        ctx.lineTo(0, yTop + 45);
        ctx.closePath();
        ctx.fill();

        // Underground dark channel (暗渠) from mountain foot to oasis outlet
        var chStartX = xMtn * 0.78, chStartY = yMid + 46;
        var chEndX = xOut, chEndY = yLow + 6;
        ctx.strokeStyle = '#1e3a5f';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(chStartX, chStartY); ctx.lineTo(chEndX, chEndY); ctx.stroke();

        // Animated water inside dark channel
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(chStartX, chStartY); ctx.lineTo(chEndX, chEndY); ctx.stroke();
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 12]);
        ctx.lineDashOffset = -state.t * 44;
        ctx.stroke();
        ctx.setLineDash([]);

        // Vertical shafts (竖井)
        for (var i = 1; i <= 4; i++) {
          var u = i / 5;
          var sx = G.util.lerp(chStartX, chEndX, u);
          var groundAtX = G.util.lerp(yMid, yLow, (sx - xMtn) / (xOut - xMtn));
          var chanAtX = G.util.lerp(chStartY, chEndY, u);
          ctx.fillStyle = '#475569';
          ctx.fillRect(sx - 4, groundAtX - 3, 8, chanAtX - groundAtX + 3);
        }

        // Open channel & green oasis crops on right
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(xOut, yLow, w - xOut, 9);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(xOut + 12, yLow - 8, w - xOut - 22, 8);
        // Little grape/melon trees
        for (var tr = 0; tr < 3; tr++) {
          var tx = xOut + 26 + tr * Math.min(44, (w - xOut - 40) / 3);
          ctx.fillStyle = '#78350f'; ctx.fillRect(tx - 2, yLow - 18, 4, 10);
          ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.arc(tx, yLow - 24, 10, 0, Math.PI * 2); ctx.fill();
        }

        // Evaporation wavy lines above surface (stronger when temp is higher)
        var evapCount = Math.round((state.temp - 15) / 5);
        ctx.strokeStyle = 'rgba(234, 88, 12, 0.55)';
        ctx.lineWidth = 2;
        for (var e = 0; e < evapCount; e++) {
          var ex = xMtn + 30 + e * ((xOut - xMtn - 40) / Math.max(1, evapCount));
          var ey = G.util.lerp(yMid, yLow, (ex - xMtn) / (xOut - xMtn)) - 12 - ((state.t * 25 + e * 9) % 24);
          ctx.beginPath();
          ctx.moveTo(ex, ey);
          ctx.quadraticCurveTo(ex - 4, ey - 8, ex, ey - 16);
          ctx.stroke();
        }

        // Labels
        ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'center';
        ctx.fillStyle = '#1e3a5f';
        ctx.fillText('高山冰雪融水', xMtn * 0.42, yTop + 18);
        ctx.fillStyle = '#475569';
        ctx.fillText('竖井（通风/挖土）', (xMtn + xOut) * 0.45, yMid - 14);
        ctx.fillStyle = '#fff';
        ctx.fillText('地下暗渠（避免水分蒸发！）', (chStartX + chEndX) * 0.5, (chStartY + chEndY) * 0.5 + 24);
        ctx.fillStyle = '#15803d';
        ctx.fillText('明渠→绿洲农田', xOut + (w - xOut) * 0.5, yLow - 42);
      }

      // ---- Draw West-to-East Gas Pipeline ----
      function drawOil(w, h) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);

        var fit = G.geo.fitFlat('china', { x: 10, y: 10, w: w - 20, h: h - 20 }, [72, 2, 137, 55]);
        G.geo.drawFlat(ctx, 'china', fit, {
          land: '#f3efe2',
          highlight: { '新疆': '#fde68a', '上海': '#fca5a5', '广东': '#93c5fd' },
          border: 'rgba(80,80,80,0.3)',
          borderWidth: 0.6
        });

        var gl = state.gasLine;
        drawFlowLine(ctx, fit, GAS_LINE1, '#e11d48', 5.5, state.t, gl === 'all' || gl === 'line1');
        drawFlowLine(ctx, fit, GAS_LINE2, '#2563eb', 5.5, state.t, gl === 'all' || gl === 'line2');

        var pts = [
          { name: '轮南(一线起点)', lon: 84.2, lat: 41.3, dx: 0, dy: -14, col: '#e11d48' },
          { name: '霍尔果斯(二线)', lon: 80.4, lat: 44.2, dx: 6, dy: -14, col: '#2563eb' },
          { name: '上海', lon: 121.5, lat: 31.2, dx: 18, dy: 4, col: '#e11d48' },
          { name: '广州', lon: 113.3, lat: 23.1, dx: 20, dy: 12, col: '#2563eb' }
        ];
        pts.forEach(function (pt) {
          var p = fit.project(pt.lon, pt.lat);
          ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, Math.PI * 2);
          ctx.fillStyle = pt.col; ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();

          ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'center';
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.94)';
          ctx.strokeText(pt.name, p[0] + pt.dx, p[1] + pt.dy);
          ctx.fillStyle = pt.col;
          ctx.fillText(pt.name, p[0] + pt.dx, p[1] + pt.dy);
        });

        drawRoundedRect(ctx, 12, 12, w < 460 ? 168 : 210, 56, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1; ctx.stroke();
        ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'left';
        ctx.fillStyle = '#e11d48'; ctx.fillText('━━ 西气东输一线（轮南→上海）', 20, 32);
        ctx.fillStyle = '#2563eb'; ctx.fillText('━━ 西气东输二线（霍尔果斯→广州）', 20, 52);
      }

      function onPointerDown(e) {
        if (curStep !== 'oasis' || state.oasisView !== 'map' || !state.mapFit) return;
        var rect = cv.canvas.getBoundingClientRect();
        var px = e.clientX - rect.left, py = e.clientY - rect.top;
        var best = null, bd = 34;
        OASES.forEach(function (o) {
          var p = state.mapFit.project(o.lon, o.lat);
          var d = Math.hypot(px - p[0], py - p[1]);
          if (d < bd) { bd = d; best = o; }
        });
        if (best) { state.selOasis = best; renderControls(); }
      }

      cv.canvas.addEventListener('pointerdown', onPointerDown);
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
        if (curStep === 'oasis') {
          if (state.oasisView === 'map') drawOasisMap(cv.w, cv.h);
          else drawKarez(cv.w, cv.h);
        } else {
          drawOil(cv.w, cv.h);
        }

        rafId = requestAnimationFrame(frame);
      }
      rafId = requestAnimationFrame(frame);

      return {
        destroy: function () {
          cancelAnimationFrame(rafId);
          window.removeEventListener('resize', onResize);
          cv.canvas.removeEventListener('pointerdown', onPointerDown);
        }
      };
    }
  });
})();
