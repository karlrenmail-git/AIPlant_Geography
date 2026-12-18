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

  function drawFlowArrow(ctx, x1, y1, cx, cy, x2, y2, color, lw, phase) {
    // Draw curved dashed/animated arrow
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 3.5;
    ctx.lineCap = 'round';
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -(phase * 36);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Arrowhead at end
    var ang = Math.atan2(y2 - cy, x2 - cx);
    var head = 11;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(ang - 0.45) * head, y2 - Math.sin(ang - 0.45) * head);
    ctx.lineTo(x2 - Math.cos(ang + 0.45) * head, y2 - Math.sin(ang + 0.45) * head);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawThermometer(ctx, x, y, h, fillRatio, color, tempText) {
    ctx.save();
    rrect(ctx, x - 7, y, 14, h, 7);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.8; ctx.stroke();
    var fh = Math.max(8, (h - 10) * fillRatio);
    rrect(ctx, x - 4, y + h - fh - 4, 8, fh, 4);
    ctx.fillStyle = color; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y + h + 4, 11, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillStyle = '#1e293b';
    ctx.textAlign = 'center';
    ctx.fillText(tempText, x, y - 8);
    ctx.restore();
  }

  GEO.anims.register('monsoon', {
    title: '季风',
    create: function (el, opts) {
      opts = opts || {};
      el.innerHTML = '';
      var root = G.util.el('div', 'an-monsoon-root');
      root.style.cssText = 'font-family:' + FONT + ';color:#1e293b;user-select:none;';
      el.appendChild(root);

      var STEPS = [
        { id: 'thermal', label: '🌡️ 海陆热力差异' },
        { id: 'asia', label: '🌏 亚洲冬夏季风' },
        { id: 'india', label: '🌧️ 南亚季风与旱涝' }
      ];
      var step = STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'thermal';

      var tabBar = G.util.el('div', 'an-monsoon-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);
      var tabBtns = {};
      STEPS.forEach(function (s) {
        var b = G.util.el('button', 'an-monsoon-tab', s.label);
        b.style.cssText = 'border:none;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';';
        b.onclick = function () { setStep(s.id); };
        tabBar.appendChild(b);
        tabBtns[s.id] = b;
      });

      var cvWrap = G.util.el('div', 'an-monsoon-cv');
      cvWrap.style.cssText = 'border-radius:12px;overflow:hidden;background:#e8f4fd;border:1px solid #d5e6f5;';
      root.appendChild(cvWrap);
      var cv = G.util.canvas(cvWrap, 0.58, 460);

      var ctrl = G.util.el('div', 'an-monsoon-ctrl');
      ctrl.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:8px;padding:8px 12px;background:#f4f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrl);

      var cap = G.util.el('div', 'an-monsoon-cap');
      cap.style.cssText = 'margin-top:8px;padding:8px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.5;color:#334155;';
      root.appendChild(cap);

      var state = {
        season: 'summer', // 'summer' | 'winter'
        playing: true,
        indiaStrength: 50, // 0=弱(旱灾), 50=正常(风调雨顺), 100=强(涝灾)
        time: 0
      };

      function btnStyle(active, color) {
        return 'border:none;border-radius:8px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';' +
          (active ? 'background:' + (color || '#2563eb') + ';color:#fff;' : 'background:#e2e8f0;color:#334155;');
      }

      function buildControls() {
        ctrl.innerHTML = '';
        if (step === 'thermal' || step === 'asia') {
          var bSum = G.util.el('button', '', '☀️ 夏季（夏季风）');
          bSum.style.cssText = btnStyle(state.season === 'summer', '#ea580c');
          bSum.onclick = function () { state.season = 'summer'; buildControls(); updateCaption(); };
          var bWin = G.util.el('button', '', '❄️ 冬季（冬季风）');
          bWin.style.cssText = btnStyle(state.season === 'winter', '#0284c7');
          bWin.onclick = function () { state.season = 'winter'; buildControls(); updateCaption(); };
          var bPlay = G.util.el('button', '', state.playing ? '⏸ 暂停气流' : '▶ 播放气流');
          bPlay.style.cssText = btnStyle(false);
          bPlay.onclick = function () { state.playing = !state.playing; bPlay.textContent = state.playing ? '⏸ 暂停气流' : '▶ 播放气流'; };
          ctrl.appendChild(bSum); ctrl.appendChild(bWin); ctrl.appendChild(bPlay);
        } else {
          var bRain = G.util.el('button', '', '🌧️ 雨季（6~9月 西南季风）');
          bRain.style.cssText = btnStyle(state.season === 'summer', '#0d9488');
          bRain.onclick = function () { state.season = 'summer'; buildControls(); updateCaption(); };
          var bDry = G.util.el('button', '', '☀️ 旱季（10~5月 东北季风）');
          bDry.style.cssText = btnStyle(state.season === 'winter', '#d97706');
          bDry.onclick = function () { state.season = 'winter'; buildControls(); updateCaption(); };
          ctrl.appendChild(bRain); ctrl.appendChild(bDry);
          if (state.season === 'summer') {
            var lbl = G.util.el('span', '', '西南季风强弱：');
            var sl = G.util.el('input');
            sl.type = 'range'; sl.min = 0; sl.max = 100; sl.value = state.indiaStrength;
            sl.style.cssText = 'flex:1;min-width:110px;accent-color:#0d9488;';
            sl.oninput = function () { state.indiaStrength = Number(sl.value); updateCaption(); };
            ctrl.appendChild(lbl); ctrl.appendChild(sl);
          }
        }
      }

      function updateCaption() {
        if (step === 'thermal') {
          cap.textContent = state.season === 'summer'
            ? '夏季：陆地升温比海洋快→陆地热、空气上升形成低压，风从海洋吹向陆地，带来丰沛水汽！'
            : '冬季：陆地降温比海洋快→陆地冷、空气下沉形成高压，风从陆地吹向海洋，寒冷干燥！';
        } else if (step === 'asia') {
          cap.textContent = state.season === 'summer'
            ? '亚洲夏季风：从太平洋吹来东南季风、从印度洋吹来西南季风，温暖湿润，给亚洲东部和南部带来丰沛降水。'
            : '亚洲冬季风：发源于西伯利亚和蒙古高压，东亚吹西北季风、南亚吹东北季风，寒冷干燥。';
        } else {
          if (state.season === 'winter') {
            cap.textContent = '南亚旱季（10月~次年5月）：盛行来自陆地的东北季风，降水稀少，气候干燥。';
          } else if (state.indiaStrength < 32) {
            cap.textContent = '西南季风来得晚、退得早、风力偏弱 → 降水严重不足，容易发生【旱灾】！';
          } else if (state.indiaStrength > 68) {
            cap.textContent = '西南季风来得早、退得晚、风力过强 → 暴雨连绵，容易发生【水灾（涝灾）】！';
          } else {
            cap.textContent = '南亚雨季（6~9月）：西南季风从印度洋带来大量水汽，强度适中时风调雨顺、农业丰收！';
          }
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

      function drawThermal(ctx, w, h) {
        var isSum = state.season === 'summer';
        var sky = ctx.createLinearGradient(0, 0, 0, h * 0.7);
        if (isSum) { sky.addColorStop(0, '#7dd3fc'); sky.addColorStop(1, '#fef9c3'); }
        else { sky.addColorStop(0, '#94a3b8'); sky.addColorStop(1, '#e2e8f0'); }
        ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

        // Sun or winter cloud
        if (isSum) {
          ctx.beginPath(); ctx.arc(w * 0.14, h * 0.16, 22, 0, Math.PI * 2);
          ctx.fillStyle = '#facc15'; ctx.fill();
          ctx.strokeStyle = '#f97316'; ctx.lineWidth = 3; ctx.stroke();
        } else {
          ctx.font = '28px ' + FONT; ctx.fillText('❄️', w * 0.1, h * 0.18);
        }

        // Land (left) and Ocean (right)
        var surfY = h * 0.72;
        ctx.fillStyle = isSum ? '#c2935b' : '#b8c4cc';
        ctx.fillRect(0, surfY, w * 0.52, h - surfY);
        ctx.fillStyle = isSum ? '#65a30d' : '#94a3b8';
        ctx.fillRect(0, surfY, w * 0.52, 10);

        ctx.fillStyle = '#2b82d4';
        ctx.fillRect(w * 0.52, surfY + 4, w * 0.48, h - surfY);
        // Waves
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (var wx = w * 0.52; wx < w; wx += 22) {
          ctx.moveTo(wx, surfY + 8);
          ctx.quadraticCurveTo(wx + 11, surfY + 2, wx + 22, surfY + 8);
        }
        ctx.stroke();

        // Thermometers
        var thH = Math.min(82, h * 0.24);
        drawThermometer(ctx, w * 0.13, surfY - thH - 22, thH, isSum ? 0.92 : 0.22, isSum ? '#ef4444' : '#3b82f6', isSum ? '34℃ 热' : '-5℃ 冷');
        drawThermometer(ctx, w * 0.87, surfY - thH - 22, thH, isSum ? 0.58 : 0.46, isSum ? '#0ea5e9' : '#f59e0b', isSum ? '24℃ 凉' : '12℃ 暖');

        // Pressure badges
        pill(ctx, isSum ? '陆地：低压' : '陆地：高压', w * 0.28, surfY + 26, isSum ? '#fee2e2' : '#dbeafe', isSum ? '#b91c1c' : '#1d4ed8', 13);
        pill(ctx, isSum ? '海洋：高压' : '海洋：低压', w * 0.76, surfY + 26, isSum ? '#dbeafe' : '#fee2e2', isSum ? '#1d4ed8' : '#b91c1c', 13);

        // Animated circulation loop
        var ph = state.time * 1.4;
        var lx = w * 0.30, rx = w * 0.72, topY = h * 0.24, botY = surfY - 26;
        if (isSum) {
          // Rising warm air over land
          drawFlowArrow(ctx, lx, botY, lx - 12, (topY + botY) / 2, lx, topY, '#ef4444', 4, ph);
          // Upper air land -> ocean
          drawFlowArrow(ctx, lx + 12, topY, w * 0.51, topY - 12, rx - 12, topY, '#f97316', 3.5, ph);
          // Sinking cool air over ocean
          drawFlowArrow(ctx, rx, topY, rx + 12, (topY + botY) / 2, rx, botY, '#0284c7', 4, ph);
          // Surface sea breeze: Ocean -> Land
          drawFlowArrow(ctx, rx - 12, botY, w * 0.51, botY + 8, lx + 12, botY, '#0d9488', 5, ph);

          pill(ctx, '⬆️ 热空气上升', lx, (topY + botY) / 2, '#fee2e2', '#b91c1c', 13);
          pill(ctx, '⬇️ 凉空气下沉', rx, (topY + botY) / 2, '#e0f2fe', '#0369a1', 13);
          pill(ctx, '⬅️ 湿润海风（海洋吹向陆地）', w * 0.51, botY - 22, '#ccfbf1', '#0f766e', 13);
        } else {
          // Sinking cold air over land
          drawFlowArrow(ctx, lx, topY, lx - 12, (topY + botY) / 2, lx, botY, '#2563eb', 4, ph);
          // Surface land breeze: Land -> Ocean
          drawFlowArrow(ctx, lx + 12, botY, w * 0.51, botY + 8, rx - 12, botY, '#0284c7', 5, ph);
          // Rising warm air over ocean
          drawFlowArrow(ctx, rx, botY, rx + 12, (topY + botY) / 2, rx, topY, '#f97316', 4, ph);
          // Upper air ocean -> land
          drawFlowArrow(ctx, rx - 12, topY, w * 0.51, topY - 12, lx + 12, topY, '#64748b', 3.5, ph);

          pill(ctx, '⬇️ 冷空气下沉', lx, (topY + botY) / 2, '#dbeafe', '#1d4ed8', 13);
          pill(ctx, '⬆️ 暖空气上升', rx, (topY + botY) / 2, '#ffedd5', '#c2410c', 13);
          pill(ctx, '➡️ 干冷陆风（陆地吹向海洋）', w * 0.51, botY - 22, '#e0f2fe', '#0369a1', 13);
        }

        pill(ctx, isSum ? '☀️ 夏季：陆地升温快、海洋升温慢' : '❄️ 冬季：陆地降温快、海洋降温慢', w * 0.5, 20, '#ffffff', '#1e3a8a', 14);
      }

      function drawAsia(ctx, w, h) {
        var isSum = state.season === 'summer';
        ctx.fillStyle = '#c9e6fc'; ctx.fillRect(0, 0, w, h);
        var fit = G.geo.fitFlat('world', { x: 8, y: 34, w: w - 16, h: h - 42 }, [48, -8, 152, 60]);
        G.geo.drawFlat(ctx, 'world', fit, { land: isSum ? '#b7df9b' : '#d8e3dc', border: 'rgba(60,80,60,0.35)', borderWidth: 0.7 });

        var ph = state.time * 1.4;
        if (isSum) {
          // Asian low
          var pLow = fit.project(88, 38);
          pill(ctx, '低气压', pLow[0], pLow[1], '#fee2e2', '#b91c1c', 13);
          // Pacific High -> Southeast monsoon
          var pPac = fit.project(142, 16);
          var pEast = fit.project(116, 36);
          var pEast2 = fit.project(112, 26);
          drawFlowArrow(ctx, pPac[0], pPac[1], (pPac[0] + pEast[0]) / 2 + 12, (pPac[1] + pEast[1]) / 2, pEast[0], pEast[1], '#e11d48', 4.5, ph);
          drawFlowArrow(ctx, pPac[0] - 10, pPac[1] + 15, (pPac[0] + pEast2[0]) / 2, (pPac[1] + pEast2[1]) / 2 + 10, pEast2[0], pEast2[1], '#e11d48', 4, ph);
          // Indian Ocean -> Southwest monsoon
          var pInd = fit.project(65, 2);
          var pSA = fit.project(82, 24);
          var pSA2 = fit.project(98, 22);
          drawFlowArrow(ctx, pInd[0], pInd[1], (pInd[0] + pSA[0]) / 2 - 8, (pInd[1] + pSA[1]) / 2, pSA[0], pSA[1], '#0d9488', 4.5, ph);
          drawFlowArrow(ctx, pInd[0] + 24, pInd[1] + 6, (pInd[0] + pSA2[0]) / 2, (pInd[1] + pSA2[1]) / 2 + 10, pSA2[0], pSA2[1], '#0d9488', 4, ph);

          var lSE = fit.project(133, 24);
          var lSW = fit.project(71, 10);
          pill(ctx, '东南季风（太平洋）', G.util.clamp(lSE[0], 78, w - 78), G.util.clamp(lSE[1], 52, h - 22), '#ffe4e6', '#be123c', 13);
          pill(ctx, '西南季风（印度洋）', G.util.clamp(lSW[0], 78, w - 78), G.util.clamp(lSW[1], 52, h - 22), '#ccfbf1', '#0f766e', 13);
        } else {
          // Siberian high
          var pHigh = fit.project(96, 50);
          pill(ctx, '蒙古—西伯利亚高压', G.util.clamp(pHigh[0], 82, w - 82), G.util.clamp(pHigh[1], 48, h - 24), '#dbeafe', '#1d4ed8', 13);
          // Northwest monsoon to East Asia
          var pE1 = fit.project(125, 24);
          var pE2 = fit.project(116, 18);
          drawFlowArrow(ctx, pHigh[0] + 15, pHigh[1] + 12, pHigh[0] + 55, pHigh[1] + 45, pE1[0], pE1[1], '#2563eb', 4.5, ph);
          drawFlowArrow(ctx, pHigh[0] + 5, pHigh[1] + 14, pHigh[0] + 25, pHigh[1] + 65, pE2[0], pE2[1], '#2563eb', 4, ph);
          // Northeast monsoon to South Asia
          var pS1 = fit.project(74, 12);
          drawFlowArrow(ctx, pHigh[0] - 18, pHigh[1] + 16, fit.project(86, 26)[0], fit.project(86, 26)[1], pS1[0], pS1[1], '#0284c7', 4.5, ph);

          var lNW = fit.project(128, 34);
          var lNE = fit.project(76, 20);
          pill(ctx, '西北季风（干冷）', G.util.clamp(lNW[0], 72, w - 72), G.util.clamp(lNW[1], 52, h - 22), '#dbeafe', '#1d4ed8', 13);
          pill(ctx, '东北季风（干燥）', G.util.clamp(lNE[0], 72, w - 72), G.util.clamp(lNE[1], 52, h - 22), '#e0f2fe', '#0369a1', 13);
        }
        pill(ctx, isSum ? '亚洲夏季风风向图（温暖湿润）' : '亚洲冬季风风向图（寒冷干燥）', w * 0.5, 18, '#ffffff', '#1e3a8a', 13);
      }

      function drawIndia(ctx, w, h) {
        var isRain = state.season === 'summer';
        ctx.fillStyle = '#c9e6fc'; ctx.fillRect(0, 0, w, h);
        var fit = G.geo.fitFlat('world', { x: 8, y: 34, w: w - 16, h: h - 42 }, [60, 2, 102, 36]);
        var indColor = !isRain ? '#e7d7a7' : (state.indiaStrength < 32 ? '#e5c687' : (state.indiaStrength > 68 ? '#6db89b' : '#9ed47a'));
        G.geo.drawFlat(ctx, 'world', fit, { land: '#d8e4cf', highlight: { IND: indColor }, border: 'rgba(60,80,60,0.4)', borderWidth: 0.8 });

        var ph = state.time * (isRain ? (0.6 + state.indiaStrength * 0.018) : 1.1);
        var pInd = fit.project(78.5, 21.5);
        var pHim = fit.project(82, 29.5);
        pill(ctx, '⛰️ 喜马拉雅山脉', pHim[0], pHim[1], '#f1f5f9', '#475569', 13);

        if (isRain) {
          var lw = 2.5 + state.indiaStrength * 0.035;
          var a1s = fit.project(65, 8), a1e = fit.project(76, 22);
          var a2s = fit.project(72, 5), a2e = fit.project(86, 24);
          var a3s = fit.project(85, 6), a3e = fit.project(92, 25);
          drawFlowArrow(ctx, a1s[0], a1s[1], (a1s[0] + a1e[0]) / 2 - 8, (a1s[1] + a1e[1]) / 2, a1e[0], a1e[1], '#0d9488', lw, ph);
          drawFlowArrow(ctx, a2s[0], a2s[1], (a2s[0] + a2e[0]) / 2, (a2s[1] + a2e[1]) / 2 + 6, a2e[0], a2e[1], '#0d9488', lw, ph);
          drawFlowArrow(ctx, a3s[0], a3s[1], (a3s[0] + a3e[0]) / 2 + 6, (a3s[1] + a3e[1]) / 2, a3e[0], a3e[1], '#0d9488', lw, ph);

          // Raindrops proportional to strength
          var drops = Math.round(state.indiaStrength / 10);
          ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2;
          for (var i = 0; i < drops; i++) {
            var dx = pInd[0] - 32 + (i % 5) * 16;
            var dy = pInd[1] - 18 + ((Math.floor(i / 5) * 18 + state.time * 45) % 36);
            ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx - 3, dy + 8); ctx.stroke();
          }

          var status = state.indiaStrength < 32 ? '⚠️ 季风偏弱 → 旱灾！' : (state.indiaStrength > 68 ? '🌊 季风过强 → 涝灾！' : '🌾 风调雨顺 → 丰收！');
          var sBg = state.indiaStrength < 32 ? '#fef3c7' : (state.indiaStrength > 68 ? '#dbeafe' : '#dcfce7');
          var sFg = state.indiaStrength < 32 ? '#b45309' : (state.indiaStrength > 68 ? '#1d4ed8' : '#15803d');
          pill(ctx, status, pInd[0], pInd[1] + 6, sBg, sFg, 14);
          pill(ctx, '西南季风（来自印度洋）', fit.project(74, 8)[0], fit.project(74, 8)[1], '#ccfbf1', '#0f766e', 13);
        } else {
          var b1s = fit.project(88, 26), b1e = fit.project(70, 12);
          var b2s = fit.project(82, 25), b2e = fit.project(66, 15);
          drawFlowArrow(ctx, b1s[0], b1s[1], (b1s[0] + b1e[0]) / 2, (b1s[1] + b1e[1]) / 2, b1e[0], b1e[1], '#d97706', 4, ph);
          drawFlowArrow(ctx, b2s[0], b2s[1], (b2s[0] + b2e[0]) / 2, (b2s[1] + b2e[1]) / 2, b2e[0], b2e[1], '#d97706', 4, ph);
          pill(ctx, '☀️ 旱季：降水稀少', pInd[0], pInd[1] + 6, '#fef3c7', '#b45309', 14);
          pill(ctx, '东北季风（来自陆地）', fit.project(74, 10)[0], fit.project(74, 10)[1], '#ffedd5', '#c2410c', 13);
        }
        pill(ctx, isRain ? '南亚雨季：西南季风决定旱涝' : '南亚旱季：东北季风干燥少雨', w * 0.5, 18, '#ffffff', '#1e3a8a', 13);
      }

      function render() {
        var ctx = cv.ctx, w = cv.w, h = cv.h;
        ctx.clearRect(0, 0, w, h);
        if (step === 'thermal') drawThermal(ctx, w, h);
        else if (step === 'asia') drawAsia(ctx, w, h);
        else drawIndia(ctx, w, h);
      }

      function onResize() {
        var w = cvWrap.clientWidth || 600;
        var aspect = w < 500 ? 0.78 : 0.56;
        var h = Math.max(260, Math.min(w * aspect, 460));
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
        if (state.playing) state.time += dt;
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
