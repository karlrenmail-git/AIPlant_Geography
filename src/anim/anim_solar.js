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

  // Deterministic starfield
  var STARS = [];
  for (var si = 0; si < 90; si++) {
    STARS.push({
      x: ((si * 73 + 19) % 100) / 100,
      y: ((si * 41 + 37) % 100) / 100,
      r: (si % 3 === 0) ? 1.6 : 1.0,
      p: si * 0.7
    });
  }
  function drawStars(ctx, w, h, t) {
    var bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(1, '#020617');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < STARS.length; i++) {
      var s = STARS[i];
      var a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.8 + s.p));
      ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  var PLANETS = [
    { name: '水星', r: 4.5, orbit: 0.16, speed: 1.9, col: '#94a3b8', desc: '第1颗：离太阳最近、体积最小的行星，昼夜温差极大。' },
    { name: '金星', r: 6.5, orbit: 0.25, speed: 1.4, col: '#f59e0b', desc: '第2颗：厚厚二氧化碳温室效应，表面高达460℃，最热！' },
    { name: '地球', r: 7.5, orbit: 0.35, speed: 1.0, col: '#38bdf8', isEarth: true, desc: '第3颗：日地距离适中，有液态水和大气层，我们的生命家园！' },
    { name: '火星', r: 6.0, orbit: 0.45, speed: 0.78, col: '#ef4444', desc: '第4颗：红色星球，大气稀薄寒冷，人类探索的重点。' },
    { name: '木星', r: 12.5, orbit: 0.58, speed: 0.48, col: '#d97706', desc: '第5颗：太阳系体积和质量最大的气态巨行星，有大红斑。' },
    { name: '土星', r: 10.5, orbit: 0.72, speed: 0.36, col: '#eab308', ring: true, desc: '第6颗：拥有最美丽壮观的冰雪光环！' },
    { name: '天王星', r: 8.0, orbit: 0.84, speed: 0.26, col: '#67e8f9', desc: '第7颗：蓝绿色冰巨星，几乎“躺着”公转。' },
    { name: '海王星', r: 7.8, orbit: 0.95, speed: 0.20, col: '#3b82f6', desc: '第8颗：离太阳最远的蓝色行星，狂风呼啸。' }
  ];

  G.anims.register('solar', {
    title: '地球的宇宙环境',
    create: function (el, opts) {
      opts = opts || {};
      var STEPS = [
        { id: 'system', label: '🪐 八大行星公转' },
        { id: 'earth', label: '🌍 地球的特殊性' },
        { id: 'moon', label: '🌙 月球与地月系' }
      ];
      var curStep = 'system';
      for (var i = 0; i < STEPS.length; i++) {
        if (STEPS[i].id === opts.step) curStep = opts.step;
      }

      el.innerHTML = '';
      var style = document.createElement('style');
      style.textContent =
        '.an-solar-wrap{font-family:' + FONT + ';color:#1e293b;user-select:none;}' +
        '.an-solar-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;}' +
        '.an-solar-tab{border:none;border-radius:999px;padding:6px 13px;font-size:13px;font-weight:700;cursor:pointer;background:#e2e8f0;color:#334155;transition:all .15s;font-family:inherit;}' +
        '.an-solar-tab.active{background:#4f46e5;color:#fff;box-shadow:0 2px 8px rgba(79,70,229,.35);}' +
        '.an-solar-stage{border-radius:14px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,.18);background:#020617;}' +
        '.an-solar-cap{margin-top:8px;padding:8px 12px;border-radius:10px;background:#eef2ff;border:1px solid #c7d2fe;font-size:13.5px;line-height:1.45;color:#312e81;font-weight:600;}' +
        '.an-solar-ctrl{margin-top:8px;padding:8px 12px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:13px;}' +
        '.an-solar-btn{border:none;border-radius:8px;padding:6px 11px;font-size:13px;font-weight:700;cursor:pointer;background:#4f46e5;color:#fff;font-family:inherit;}' +
        '.an-solar-btn.sec{background:#e2e8f0;color:#334155;}' +
        '.an-solar-btn.sec.on{background:#0ea5e9;color:#fff;}' +
        '.an-solar-slider{flex:1;min-width:110px;accent-color:#4f46e5;cursor:pointer;}';
      el.appendChild(style);

      var wrap = G.util.el('div', 'an-solar-wrap');
      var tabsEl = G.util.el('div', 'an-solar-tabs');
      var stageEl = G.util.el('div', 'an-solar-stage');
      var capEl = G.util.el('div', 'an-solar-cap');
      var ctrlEl = G.util.el('div', 'an-solar-ctrl');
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
        sysPlaying: true,
        sysSpeed: 1.0,
        selectedPlanet: 2, // Earth
        planetAngles: [0.4, 2.1, 0.9, 3.6, 5.2, 1.5, 4.1, 2.8],
        // earth step
        earthAU: 1.0, // 0.5 .. 1.8
        showAtmo: true,
        // moon step
        moonAngle: 45, // deg, 0=right(toward sun? let's put sun on LEFT, so 180=new moon, 0=full moon)
        moonPlaying: true
      };

      var tabBtns = {};
      STEPS.forEach(function (s) {
        var b = G.util.el('button', 'an-solar-tab', s.label);
        b.onclick = function () { setStep(s.id); };
        tabsEl.appendChild(b);
        tabBtns[s.id] = b;
      });

      var uiRefs = {};
      function buildControls() {
        ctrlEl.innerHTML = '';
        uiRefs = {};
        if (curStep === 'system') {
          var playBtn = G.util.el('button', 'an-solar-btn', state.sysPlaying ? '⏸ 暂停' : '▶ 播放');
          playBtn.onclick = function () {
            state.sysPlaying = !state.sysPlaying;
            playBtn.textContent = state.sysPlaying ? '⏸ 暂停' : '▶ 播放';
          };
          var spLbl = G.util.el('span', '', '公转速度：' + state.sysSpeed.toFixed(1) + 'x');
          spLbl.style.fontWeight = '700';
          var sl = document.createElement('input');
          sl.type = 'range'; sl.min = 0.2; sl.max = 3; sl.step = 0.1; sl.value = state.sysSpeed;
          sl.className = 'an-solar-slider';
          sl.oninput = function () {
            state.sysSpeed = parseFloat(sl.value);
            spLbl.textContent = '公转速度：' + state.sysSpeed.toFixed(1) + 'x';
          };
          ctrlEl.appendChild(playBtn);
          ctrlEl.appendChild(spLbl);
          ctrlEl.appendChild(sl);
          // Planet quick select buttons
          var pBtns = [];
          PLANETS.forEach(function (p, idx) {
            var pb = G.util.el('button', 'an-solar-btn sec' + (state.selectedPlanet === idx ? ' on' : ''), p.name);
            pb.style.padding = '4px 8px';
            pb.onclick = function () {
              state.selectedPlanet = idx;
              pBtns.forEach(function (x, j) { x.className = 'an-solar-btn sec' + (j === idx ? ' on' : ''); });
              updateCaption();
            };
            pBtns.push(pb);
            ctrlEl.appendChild(pb);
          });
        } else if (curStep === 'earth') {
          var lbl = G.util.el('span', '', '日地距离：' + state.earthAU.toFixed(2) + ' 天文单位');
          lbl.style.fontWeight = '700';
          var sl = document.createElement('input');
          sl.type = 'range'; sl.min = 0.55; sl.max = 1.65; sl.step = 0.01; sl.value = state.earthAU;
          sl.className = 'an-solar-slider';
          sl.oninput = function () {
            state.earthAU = parseFloat(sl.value);
            lbl.textContent = '日地距离：' + state.earthAU.toFixed(2) + ' 天文单位';
            updateCaption();
          };
          var resetBtn = G.util.el('button', 'an-solar-btn sec', '🌍 回到地球轨道 (1.00)');
          resetBtn.onclick = function () {
            state.earthAU = 1.0;
            sl.value = 1.0;
            lbl.textContent = '日地距离：1.00 天文单位';
            updateCaption();
          };
          ctrlEl.appendChild(lbl);
          ctrlEl.appendChild(sl);
          ctrlEl.appendChild(resetBtn);
        } else {
          var playBtn3 = G.util.el('button', 'an-solar-btn', state.moonPlaying ? '⏸ 暂停' : '▶ 播放');
          playBtn3.onclick = function () {
            state.moonPlaying = !state.moonPlaying;
            playBtn3.textContent = state.moonPlaying ? '⏸ 暂停' : '▶ 播放';
          };
          var lbl3 = G.util.el('span', '', '月球公转位置');
          lbl3.style.fontWeight = '700';
          var sl3 = document.createElement('input');
          sl3.type = 'range'; sl3.min = 0; sl3.max = 360; sl3.step = 1; sl3.value = state.moonAngle;
          sl3.className = 'an-solar-slider';
          sl3.oninput = function () {
            state.moonAngle = parseFloat(sl3.value);
            state.moonPlaying = false;
            playBtn3.textContent = '▶ 播放';
            updateCaption();
          };
          var presets = [
            { n: '🌑 新月', a: 180 },
            { n: '🌓 上弦月', a: 90 },
            { n: '🌕 满月', a: 0 },
            { n: '🌗 下弦月', a: 270 }
          ];
          ctrlEl.appendChild(playBtn3);
          ctrlEl.appendChild(lbl3);
          ctrlEl.appendChild(sl3);
          presets.forEach(function (pr) {
            var b = G.util.el('button', 'an-solar-btn sec', pr.n);
            b.onclick = function () {
              state.moonAngle = pr.a;
              state.moonPlaying = false;
              playBtn3.textContent = '▶ 播放';
              sl3.value = pr.a;
              updateCaption();
            };
            ctrlEl.appendChild(b);
          });
          uiRefs.moonSlider = sl3;
        }
      }

      function getPhaseName(deg) {
        var a = ((deg % 360) + 360) % 360;
        if (a >= 337.5 || a < 22.5) return '满月（农历十五左右）';
        if (a < 67.5) return '盈凸月';
        if (a < 112.5) return '上弦月（农历初七、八）';
        if (a < 157.5) return '蛾眉月';
        if (a < 202.5) return '新月/朔（农历初一）';
        if (a < 247.5) return '残月';
        if (a < 292.5) return '下弦月（农历廿二、廿三）';
        return '亏凸月';
      }

      function updateCaption() {
        if (curStep === 'system') {
          var p = PLANETS[state.selectedPlanet];
          capEl.textContent = '🪐 八大行星由近及远：水、金、地、火、木、土、天、海（均自西向东/逆时针公转）。【' + p.name + '】' + p.desc;
        } else if (curStep === 'earth') {
          var au = state.earthAU;
          if (au < 0.85) capEl.textContent = '🔥 离太阳太近（' + au.toFixed(2) + ' AU）：温度过高，液态水全部沸腾蒸发，无法孕育生命！';
          else if (au > 1.25) capEl.textContent = '🧊 离太阳太远（' + au.toFixed(2) + ' AU）：极其寒冷，海洋全部结成厚冰，生命难以存活！';
          else capEl.textContent = '🌍 地球正好位于“宜居带”（约1.00 AU）：温度适宜（均温约15℃）、有液态水、有适宜呼吸的大气！';
        } else {
          capEl.textContent = '🌙 月球是地球唯一的天然卫星，绕地球自西向东（逆时针）公转。当前月相：' + getPhaseName(state.moonAngle);
        }
      }

      function setStep(id) {
        curStep = id;
        STEPS.forEach(function (s) {
          tabBtns[s.id].className = 'an-solar-tab' + (s.id === id ? ' active' : '');
        });
        buildControls();
        updateCaption();
      }
      setStep(curStep);

      // ---- Draw Step 1: Solar System ----
      function drawSystemStep(ctx, w, h) {
        drawStars(ctx, w, h, state.time);
        var cx = w * 0.5, cy = h * 0.52;
        var maxRx = w * 0.45, maxRy = h * 0.41;

        // Sun glow
        var sunR = Math.min(w, h) * 0.055;
        var sg = ctx.createRadialGradient(cx, cy, sunR * 0.2, cx, cy, sunR * 3.2);
        sg.addColorStop(0, '#fef08a');
        sg.addColorStop(0.35, 'rgba(251,146,60,0.85)');
        sg.addColorStop(1, 'rgba(251,146,60,0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(cx, cy, sunR * 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(cx, cy, sunR, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#9a3412'; ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('太阳', cx, cy);

        // Orbits & Planets
        for (var i = 0; i < PLANETS.length; i++) {
          var p = PLANETS[i];
          var rx = maxRx * p.orbit, ry = maxRy * p.orbit;
          var sel = i === state.selectedPlanet;

          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.strokeStyle = sel ? 'rgba(56,189,248,0.85)' : (p.isEarth ? 'rgba(56,189,248,0.45)' : 'rgba(148,163,184,0.28)');
          ctx.lineWidth = sel ? 2 : 1;
          ctx.stroke();

          // Counterclockwise in screen coords = decreasing angle (-angle)
          var a = -state.planetAngles[i];
          var px = cx + Math.cos(a) * rx;
          var py = cy + Math.sin(a) * ry;
          var pr = p.r * (w < 480 ? 0.78 : 1.0);

          if (sel) {
            ctx.beginPath(); ctx.arc(px, py, pr + 6, 0, Math.PI * 2);
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.stroke();
          }
          if (p.ring) {
            ctx.save();
            ctx.translate(px, py); ctx.rotate(-0.35);
            ctx.beginPath(); ctx.ellipse(0, 0, pr * 2.1, pr * 0.65, 0, 0, Math.PI * 2);
            ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.restore();
          }
          ctx.fillStyle = p.col;
          ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
          if (p.isEarth) {
            ctx.fillStyle = '#4ade80';
            ctx.beginPath(); ctx.arc(px - 2, py - 1, pr * 0.45, 0, Math.PI * 2); ctx.fill();
          }

          // Label
          ctx.font = (sel || p.isEarth ? 'bold 13px ' : '12.5px ') + FONT;
          ctx.fillStyle = sel ? '#38bdf8' : (p.isEarth ? '#7dd3fc' : '#e2e8f0');
          ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
          ctx.fillText(p.name, px, py - pr - 4);
        }

        drawPill(ctx, '↺ 公转方向：自西向东（逆时针）', 12, 22, 'rgba(30,41,59,0.82)', '#e2e8f0', 13, 'left');
        drawPill(ctx, '口诀：水金地火 木土天海', w - 12, 22, 'rgba(79,70,229,0.88)', '#fff', 13, 'right');
      }

      // ---- Draw Step 2: Earth's Uniqueness ----
      function drawEarthStep(ctx, w, h) {
        drawStars(ctx, w, h, state.time);
        var cy = h * 0.52;

        // Big glowing Sun on the left edge
        var sunX = -w * 0.08, sunR = Math.min(w * 0.22, h * 0.46);
        var sg = ctx.createRadialGradient(sunX, cy, sunR * 0.4, sunX, cy, sunR * 2.2);
        sg.addColorStop(0, '#fef08a');
        sg.addColorStop(0.45, 'rgba(249,115,22,0.75)');
        sg.addColorStop(1, 'rgba(249,115,22,0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sunX, cy, sunR * 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(sunX, cy, sunR, 0, Math.PI * 2); ctx.fill();
        drawPill(ctx, '☀️ 太阳', 14, cy, 'rgba(154,52,18,0.85)', '#fff', 13, 'left');

        // Map AU [0.55 .. 1.65] -> x [w*0.24 .. w*0.86]
        function auToX(au) {
          return w * 0.24 + ((au - 0.55) / (1.65 - 0.55)) * (w * 0.62);
        }

        // Habitable zone band (0.85 .. 1.25 AU)
        var hz0 = auToX(0.85), hz1 = auToX(1.25);
        var hzG = ctx.createLinearGradient(hz0, 0, hz1, 0);
        hzG.addColorStop(0, 'rgba(34,197,94,0.06)');
        hzG.addColorStop(0.5, 'rgba(34,197,94,0.26)');
        hzG.addColorStop(1, 'rgba(34,197,94,0.06)');
        ctx.fillStyle = hzG;
        ctx.fillRect(hz0, 44, hz1 - hz0, h - 88);
        ctx.strokeStyle = 'rgba(74,222,128,0.55)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(hz0, 44); ctx.lineTo(hz0, h - 44); ctx.moveTo(hz1, 44); ctx.lineTo(hz1, h - 44); ctx.stroke();
        ctx.setLineDash([]);
        drawPill(ctx, '✨ 宜居带（温度适宜）', (hz0 + hz1) / 2, 26, 'rgba(22,163,74,0.88)', '#fff', 13);

        // Reference markers: Venus (0.72), Mars (1.52)
        var vx = auToX(0.72), mx = auToX(1.52);
        ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(vx, cy + h * 0.26, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde68a'; ctx.font = 'bold 12.5px ' + FONT; ctx.textAlign = 'center';
        ctx.fillText('金星(过热)', vx, cy + h * 0.26 + 22);
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(mx, cy + h * 0.26, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fca5a5';
        ctx.fillText('火星(过冷)', mx, cy + h * 0.26 + 22);

        // Earth at state.earthAU
        var ex = auToX(state.earthAU);
        var er = Math.min(w * 0.11, h * 0.20, 56);
        var tooHot = state.earthAU < 0.85;
        var tooCold = state.earthAU > 1.25;

        // Atmosphere glow
        var atmoG = ctx.createRadialGradient(ex, cy, er * 0.9, ex, cy, er * 1.32);
        if (tooHot) {
          atmoG.addColorStop(0, 'rgba(249,115,22,0.55)'); atmoG.addColorStop(1, 'rgba(249,115,22,0)');
        } else if (tooCold) {
          atmoG.addColorStop(0, 'rgba(186,230,253,0.55)'); atmoG.addColorStop(1, 'rgba(186,230,253,0)');
        } else {
          atmoG.addColorStop(0, 'rgba(56,189,248,0.65)'); atmoG.addColorStop(1, 'rgba(56,189,248,0)');
        }
        ctx.fillStyle = atmoG;
        ctx.beginPath(); ctx.arc(ex, cy, er * 1.32, 0, Math.PI * 2); ctx.fill();

        // Draw real globe with state-dependent palette!
        G.geo.drawGlobe(ctx, ex, cy, er, {
          lon0: (state.time * 22) % 360 - 180,
          lat0: 15,
          graticule: 0,
          equator: false,
          ocean: tooHot ? '#c2410c' : (tooCold ? '#bae6fd' : '#2563eb'),
          oceanLight: tooHot ? '#fb923c' : (tooCold ? '#f0f9ff' : '#60a5fa'),
          land: tooHot ? '#9a3412' : (tooCold ? '#e0f2fe' : '#4ade80'),
          shade: { sunLon: ((state.time * 22) % 360 - 180) - 70, sunLat: 0, line: false, color: 'rgba(0,10,35,0.42)' }
        });

        // Estimate surface temp for display
        var tempC = Math.round(15 + (1 - state.earthAU) * 240);
        if (state.earthAU > 1.0) tempC = Math.round(15 - (state.earthAU - 1.0) * 160);
        var stateTxt = tooHot ? ('🔥 约 ' + tempC + '℃（水已蒸发）')
          : (tooCold ? ('🧊 约 ' + tempC + '℃（全部结冰）')
            : ('💧 约 ' + tempC + '℃（液态水+大气层）'));
        var stateCol = tooHot ? '#dc2626' : (tooCold ? '#0284c7' : '#16a34a');
        drawPill(ctx, stateTxt, ex, cy - er - 18, stateCol, '#fff', 13);

        // 3 conditions badges at bottom
        var yBot = h - 22;
        drawPill(ctx, (tooHot || tooCold ? '❌' : '✅') + ' 距离适中', w * 0.24, yBot, 'rgba(30,41,59,0.85)', '#fff', 12.5);
        drawPill(ctx, (tooHot || tooCold ? '❌' : '✅') + ' 液态水', w * 0.50, yBot, 'rgba(30,41,59,0.85)', '#fff', 12.5);
        drawPill(ctx, '✅ 适宜大气层', w * 0.76, yBot, 'rgba(30,41,59,0.85)', '#fff', 12.5);
      }

      // ---- Draw Step 3: Earth-Moon System ----
      function drawMoonStep(ctx, w, h) {
        drawStars(ctx, w, h, state.time);
        var cx = w * 0.44, cy = h * 0.52;
        var orbitR = Math.min(w * 0.30, h * 0.36);
        var earthR = Math.min(w * 0.10, h * 0.16, 46);
        var moonR = Math.max(12, earthR * 0.34);

        // Sunlight arrows from the LEFT
        ctx.save();
        ctx.strokeStyle = 'rgba(253,224,71,0.55)'; ctx.lineWidth = 2;
        for (var k = -2; k <= 2; k++) {
          var ly = cy + k * (h * 0.16);
          ctx.beginPath(); ctx.moveTo(14, ly); ctx.lineTo(54, ly); ctx.stroke();
          ctx.fillStyle = 'rgba(253,224,71,0.75)';
          ctx.beginPath(); ctx.moveTo(60, ly); ctx.lineTo(51, ly - 4); ctx.lineTo(51, ly + 4); ctx.closePath(); ctx.fill();
        }
        drawPill(ctx, '☀️ 太阳光', 12, 22, 'rgba(234,88,12,0.85)', '#fff', 13, 'left');
        ctx.restore();

        // Moon orbit
        ctx.beginPath(); ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
        ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(148,163,184,0.5)'; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.setLineDash([]);

        // Earth at center (with night side on the RIGHT since sun is on the LEFT)
        var eLon = (state.time * 28) % 360 - 180;
        G.geo.drawGlobe(ctx, cx, cy, earthR, {
          lon0: eLon, lat0: 15, graticule: 0, equator: false,
          shade: { sunLon: eLon - 90, sunLat: 0, line: false, color: 'rgba(0,10,35,0.55)' }
        });
        drawPill(ctx, '地球', cx, cy + earthR + 15, 'rgba(37,99,235,0.88)', '#fff', 12.5);

        // Moon position: angle=0 is RIGHT (Full Moon, opposite sun), 90 is TOP (counterclockwise), 180 is LEFT (New Moon)
        var rad = -state.moonAngle * Math.PI / 180;
        var mx = cx + Math.cos(rad) * orbitR;
        var my = cy + Math.sin(rad) * orbitR;

        // Distance label line
        ctx.strokeStyle = 'rgba(56,189,248,0.45)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(mx, my); ctx.stroke();

        // Draw Moon (left half always lit by sun, right half dark)
        ctx.save();
        ctx.beginPath(); ctx.arc(mx, my, moonR, 0, Math.PI * 2);
        ctx.fillStyle = '#e2e8f0'; ctx.fill();
        ctx.clip();
        // Craters
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath(); ctx.arc(mx - moonR * 0.3, my - moonR * 0.2, moonR * 0.22, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(mx + moonR * 0.2, my + moonR * 0.25, moonR * 0.18, 0, Math.PI * 2); ctx.fill();
        // Dark right half (away from sun on left)
        ctx.fillStyle = 'rgba(15,23,42,0.78)';
        ctx.fillRect(mx, my - moonR, moonR + 2, moonR * 2);
        ctx.restore();
        ctx.beginPath(); ctx.arc(mx, my, moonR, 0, Math.PI * 2);
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.5; ctx.stroke();

        drawPill(ctx, '月球', mx, my - moonR - 14, 'rgba(71,85,105,0.9)', '#fff', 12.5);

        // Top-right Earth-view Moon Phase box
        var bw = w < 480 ? 116 : 142, bh = w < 480 ? 114 : 130;
        var bx = w - bw - 12, by = 12;
        roundRect(ctx, bx, by, bw, bh, 12);
        ctx.fillStyle = 'rgba(15,23,42,0.86)'; ctx.fill();
        ctx.strokeStyle = 'rgba(148,163,184,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();

        ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12.5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText('地球上看到的月相', bx + bw / 2, by + 10);

        // Render phase disk
        var px = bx + bw / 2, py = by + bh * 0.54, pr = w < 480 ? 24 : 28;
        ctx.save();
        ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fillStyle = '#1e293b'; ctx.fill();
        ctx.clip();
        // angle: 180=new, 90=first quarter (right half lit in N hemi), 0=full, 270=last quarter (left half lit)
        var a = ((state.moonAngle % 360) + 360) % 360;
        var phaseCos = Math.cos(a * Math.PI / 180); // 1=full, -1=new, 0=quarter
        var waxing = a > 0 && a < 180; // right side lit
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        if (waxing) {
          ctx.arc(px, py, pr, -Math.PI / 2, Math.PI / 2, false);
          ctx.ellipse(px, py, Math.abs(phaseCos) * pr, pr, 0, Math.PI / 2, -Math.PI / 2, phaseCos < 0);
        } else {
          ctx.arc(px, py, pr, Math.PI / 2, -Math.PI / 2, false);
          ctx.ellipse(px, py, Math.abs(phaseCos) * pr, pr, 0, -Math.PI / 2, Math.PI / 2, phaseCos < 0);
        }
        ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.2; ctx.stroke();

        var shortPhase = getPhaseName(state.moonAngle).split('（')[0];
        ctx.fillStyle = '#fde047'; ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText(shortPhase, bx + bw / 2, by + bh - 8);

        // Distance fact pill
        drawPill(ctx, '📏 地月平均距离约 38.4 万千米', w - 12, h - 20, 'rgba(30,41,59,0.85)', '#cbd5e1', 12.5, 'right');
      }

      var lastT = performance.now(), rafId = 0;
      function loop(now) {
        var dt = Math.min((now - lastT) / 1000, 0.05);
        lastT = now;
        state.time += dt;

        if (curStep === 'system' && state.sysPlaying) {
          for (var i = 0; i < PLANETS.length; i++) {
            state.planetAngles[i] += dt * PLANETS[i].speed * state.sysSpeed * 0.55;
          }
        } else if (curStep === 'moon' && state.moonPlaying) {
          state.moonAngle = (state.moonAngle + dt * 28) % 360;
          if (uiRefs.moonSlider) uiRefs.moonSlider.value = Math.round(state.moonAngle);
          updateCaption();
        }

        var ctx = cv.ctx;
        ctx.clearRect(0, 0, cv.w, cv.h);
        if (curStep === 'system') drawSystemStep(ctx, cv.w, cv.h);
        else if (curStep === 'earth') drawEarthStep(ctx, cv.w, cv.h);
        else drawMoonStep(ctx, cv.w, cv.h);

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
