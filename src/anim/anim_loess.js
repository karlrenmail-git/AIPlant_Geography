(function () {
  var G = window.GEO;
  if (!G || !G.anims) return;

  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';

  var STEPS = [
    { id: 'formation', label: '风成说：黄土从哪来' },
    { id: 'erosion', label: '水土流失实验' },
    { id: 'control', label: '综合治理措施' }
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

  function drawTree(ctx, x, y, s) {
    ctx.save();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x - 2 * s, y - 9 * s, 4 * s, 9 * s);
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(x, y - 14 * s, 8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(x - 3 * s, y - 16 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  G.anims.register('loess', {
    title: '黄土高原',
    create: function (el, opts) {
      opts = opts || {};
      var curStep = opts.step && STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'formation';

      el.innerHTML = '';
      var root = G.util.el('div', 'an-ls-root');
      root.style.cssText = 'font-family:' + FONT + ';user-select:none;color:#1e2a3a;';

      var tabBar = G.util.el('div', 'an-ls-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);

      var stage = G.util.el('div', 'an-ls-stage');
      stage.style.cssText = 'position:relative;border-radius:14px;overflow:hidden;background:#eef6ff;border:1px solid #d5e4f5;';
      root.appendChild(stage);

      var ctrlBar = G.util.el('div', 'an-ls-ctrl');
      ctrlBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px;padding:6px 10px;background:#f5f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrlBar);

      var caption = G.util.el('div', 'an-ls-cap');
      caption.style.cssText = 'margin-top:6px;padding:7px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.45;color:#3d2c00;';
      root.appendChild(caption);

      el.appendChild(root);

      var cv = G.util.canvas(stage, 0.62, 500);
      var ctx = cv.ctx;

      var state = {
        t: 0,
        playing: true,
        // formation
        windPower: 70, // 20..100
        deposit: 0.72, // 0..1
        // erosion
        veg: 20, // 0..100
        storm: true,
        gully: 0.55, // 0..1
        // control
        cTrees: true,
        cTerrace: true,
        cDam: true
      };

      function setCaption(txt) { caption.textContent = txt; }

      function renderTabs() {
        tabBar.innerHTML = '';
        STEPS.forEach(function (s) {
          var b = G.util.el('button', '', s.label);
          b.style.cssText = pillStyle(s.id === curStep, '#d97706');
          b.onclick = function () {
            curStep = s.id;
            if (curStep === 'formation') state.deposit = 0.25;
            renderTabs();
            renderControls();
          };
          tabBar.appendChild(b);
        });
      }

      function renderControls() {
        ctrlBar.innerHTML = '';
        if (curStep === 'formation') {
          var pBtn = G.util.el('button', '', state.playing ? '⏸ 暂停风沙' : '▶ 播放风沙');
          pBtn.style.cssText = pillStyle(true, '#d97706');
          pBtn.onclick = function () { state.playing = !state.playing; renderControls(); };
          ctrlBar.appendChild(pBtn);

          var lbl = G.util.el('span', '', '西北风风力：');
          ctrlBar.appendChild(lbl);
          var rng = G.util.el('input');
          rng.type = 'range'; rng.min = '20'; rng.max = '100'; rng.value = String(state.windPower);
          rng.style.cssText = 'width:120px;cursor:pointer;';
          rng.oninput = function () { state.windPower = Number(rng.value); };
          ctrlBar.appendChild(rng);

          var rst = G.util.el('button', '', '↺ 重新堆积');
          rst.style.cssText = pillStyle(false);
          rst.onclick = function () { state.deposit = 0.05; state.playing = true; renderControls(); };
          ctrlBar.appendChild(rst);

          setCaption('“风成说”：强劲的西北风从蒙古、中亚及我国西北沙漠戈壁吹来沙尘，遇太行山、秦岭阻挡沉降，日积月累形成厚达上百米的黄土高原！');
        } else if (curStep === 'erosion') {
          var lblV = G.util.el('span', '', '植被覆盖率：');
          ctrlBar.appendChild(lblV);
          var rngV = G.util.el('input');
          rngV.type = 'range'; rngV.min = '0'; rngV.max = '100'; rngV.value = String(state.veg);
          rngV.style.cssText = 'width:130px;cursor:pointer;';
          var vSpan = G.util.el('strong', '', state.veg + '%');
          vSpan.style.color = '#16a34a';
          rngV.oninput = function () {
            state.veg = Number(rngV.value);
            vSpan.textContent = state.veg + '%';
            updateErosionCaption();
          };
          ctrlBar.appendChild(rngV);
          ctrlBar.appendChild(vSpan);

          var sBtn = G.util.el('button', '', state.storm ? '⛈️ 暴雨冲刷中（点击停雨）' : '☀️ 晴天（点击模拟暴雨）');
          sBtn.style.cssText = pillStyle(state.storm, '#2563eb');
          sBtn.onclick = function () { state.storm = !state.storm; renderControls(); };
          ctrlBar.appendChild(sBtn);

          var rBtn = G.util.el('button', '', '↺ 重置坡面');
          rBtn.style.cssText = pillStyle(false);
          rBtn.onclick = function () { state.gully = 0.1; };
          ctrlBar.appendChild(rBtn);

          updateErosionCaption();
        } else if (curStep === 'control') {
          var b1 = G.util.el('button', '', (state.cTrees ? '✓ ' : '+ ') + '陡坡植树种草');
          b1.style.cssText = pillStyle(state.cTrees, '#16a34a');
          b1.onclick = function () { state.cTrees = !state.cTrees; renderControls(); };
          ctrlBar.appendChild(b1);

          var b2 = G.util.el('button', '', (state.cTerrace ? '✓ ' : '+ ') + '缓坡修筑梯田');
          b2.style.cssText = pillStyle(state.cTerrace, '#ca8a04');
          b2.onclick = function () { state.cTerrace = !state.cTerrace; renderControls(); };
          ctrlBar.appendChild(b2);

          var b3 = G.util.el('button', '', (state.cDam ? '✓ ' : '+ ') + '沟谷打坝淤地');
          b3.style.cssText = pillStyle(state.cDam, '#0284c7');
          b3.onclick = function () { state.cDam = !state.cDam; renderControls(); };
          ctrlBar.appendChild(b3);

          var count = (state.cTrees ? 1 : 0) + (state.cTerrace ? 1 : 0) + (state.cDam ? 1 : 0);
          if (count === 3) setCaption('三大措施齐发力！生物措施（植树种草）+ 工程措施（修梯田、打坝淤地），水土保住了，黄河变清了！');
          else if (count === 0) setCaption('未采取治理措施：黄土坡面光秃秃，暴雨一来泥沙滚滚而下！点击上方按钮逐个添加治理措施看看效果。');
          else setCaption('已开启 ' + count + ' 项治理措施，泥沙流失明显减少！试着把三项措施全部打开，对比河水清澈度。');
        }
      }

      function updateErosionCaption() {
        if (state.storm && state.veg < 35) {
          setCaption('警告！黄土土质疏松 + 植被稀少 + 夏季暴雨集中 = 水土流失极其严重，地表形成“千沟万壑”！试着调高植被覆盖率。');
        } else if (state.storm && state.veg >= 70) {
          setCaption('太棒了！茂密的植被像“绿色保护伞”挡住雨滴、根系牢牢抓住土壤，沟壑不再扩展，河水也清澈多了！');
        } else if (!state.storm) {
          setCaption('当前为晴天。点击“模拟暴雨”按钮，再拖动“植被覆盖率”滑块，对比不同植被下的水土流失速度！');
        } else {
          setCaption('中等植被覆盖能在一定程度上减缓雨水冲刷，但暴雨下仍有泥沙流失。把植被覆盖率拉到 80% 以上试试！');
        }
      }

      // ---- Step 1: Formation ----
      function drawFormation(w, h) {
        var sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#fde68a');
        sky.addColorStop(0.55, '#fef3c7');
        sky.addColorStop(1, '#fffbeb');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        var groundY = h * 0.78;
        ctx.fillStyle = '#334155';
        ctx.font = 'bold ' + (w < 460 ? 14 : 16) + 'px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('“风成说”演示：西北风搬运沙尘堆积成黄土高原', w / 2, 26);

        // Bedrock base
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(0, groundY, w, h - groundY);

        // Left: Gobi & Desert
        ctx.fillStyle = '#a8a29e';
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(w * 0.16, groundY - 12);
        ctx.lineTo(w * 0.22, groundY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.moveTo(w * 0.18, groundY);
        ctx.quadraticCurveTo(w * 0.28, groundY - 34, w * 0.38, groundY);
        ctx.closePath();
        ctx.fill();

        // Right: Taihang / Qinling Mountains blocking wind
        var mtnX = w * 0.76;
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.moveTo(mtnX - 24, groundY);
        ctx.lineTo(mtnX + 22, h * 0.30);
        ctx.lineTo(mtnX + 62, h * 0.44);
        ctx.lineTo(w, h * 0.36);
        ctx.lineTo(w, groundY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(mtnX + 22, h * 0.30);
        ctx.lineTo(mtnX + 42, groundY);
        ctx.lineTo(mtnX + 62, h * 0.44);
        ctx.closePath();
        ctx.fill();

        // Accumulated Loess layer in the middle (grows with state.deposit)
        var thick = 16 + state.deposit * (h * 0.28);
        var lStart = w * 0.34, lEnd = mtnX + 2;
        var lGrad = ctx.createLinearGradient(0, groundY - thick, 0, groundY);
        lGrad.addColorStop(0, '#f59e0b');
        lGrad.addColorStop(1, '#b45309');
        ctx.beginPath();
        ctx.moveTo(lStart, groundY);
        ctx.quadraticCurveTo((lStart + lEnd) * 0.5, groundY - thick * 1.15, lEnd, groundY - thick * 0.85);
        ctx.lineTo(lEnd, groundY);
        ctx.closePath();
        ctx.fillStyle = lGrad;
        ctx.fill();

        // Flying dust particles driven by wind
        var speed = 40 + state.windPower * 2.2;
        for (var i = 0; i < 42; i++) {
          var prog = ((state.t * speed * 0.004 + i / 42) % 1);
          var px = prog * (mtnX + 10);
          var py = h * 0.24 + Math.sin(prog * 6 + i) * 26 + (i % 5) * 18;
          // Near mountain, particles sink onto loess layer
          if (prog > 0.65) {
            py = G.util.lerp(py, groundY - thick * 0.9, (prog - 0.65) / 0.35);
          }
          ctx.fillStyle = prog < 0.35 ? 'rgba(180,83,9,0.65)' : 'rgba(217,119,6,0.75)';
          ctx.beginPath();
          ctx.arc(px, py, prog < 0.3 ? 3.2 : 2.1, 0, Math.PI * 2);
          ctx.fill();
        }

        // Big Northwest Wind arrow
        ctx.save();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 8]);
        ctx.lineDashOffset = -state.t * speed * 0.5;
        ctx.beginPath();
        ctx.moveTo(26, h * 0.24);
        ctx.quadraticCurveTo(w * 0.42, h * 0.16, mtnX - 18, h * 0.32);
        ctx.stroke();
        ctx.restore();

        // Labels
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#92400e';
        ctx.fillText('西北风携带沙尘 ➡', w * 0.36, h * 0.17);
        ctx.fillStyle = '#fff';
        ctx.fillText('戈壁', w * 0.10, groundY + 22);
        ctx.fillText('沙漠', w * 0.28, groundY + 22);
        ctx.fillStyle = '#fef3c7';
        ctx.fillText('深厚黄土层（黄土高原）', (lStart + lEnd) * 0.5, groundY - thick * 0.38);
        ctx.fillStyle = '#fff';
        ctx.fillText('太行山/秦岭阻挡', mtnX + 42, groundY + 22);
        ctx.fillStyle = '#475569';
        ctx.font = '12px ' + FONT;
        ctx.fillText('颗粒分选规律：粗砾石(戈壁) → 粗沙(沙漠) → 细粉沙(黄土)', w * 0.5, h - 10);
      }

      // ---- Step 2: Soil Erosion ----
      function drawErosion(w, h) {
        var isStorm = state.storm;
        var sky = ctx.createLinearGradient(0, 0, 0, h * 0.6);
        sky.addColorStop(0, isStorm ? '#475569' : '#7dd3fc');
        sky.addColorStop(1, isStorm ? '#94a3b8' : '#e0f2fe');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Slope from left-high to right-low into river
        var slopeX0 = 0, slopeY0 = h * 0.34;
        var slopeX1 = w * 0.72, slopeY1 = h * 0.80;

        // Loess hill body
        ctx.beginPath();
        ctx.moveTo(slopeX0, slopeY0);
        // Carve gullies along slope proportional to state.gully
        var segs = 12;
        for (var i = 1; i < segs; i++) {
          var u = i / segs;
          var x = G.util.lerp(slopeX0, slopeX1, u);
          var y = G.util.lerp(slopeY0, slopeY1, u);
          var dip = (i % 2 === 1) ? state.gully * 26 : -4;
          ctx.lineTo(x, y + dip);
        }
        ctx.lineTo(slopeX1, slopeY1);
        ctx.lineTo(w, slopeY1 + 26);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        var lg = ctx.createLinearGradient(0, slopeY0, 0, h);
        lg.addColorStop(0, '#d99b43');
        lg.addColorStop(1, '#92400e');
        ctx.fillStyle = lg;
        ctx.fill();

        // Vegetation on slope according to state.veg
        var treeCount = Math.round((state.veg / 100) * 16);
        for (var tr = 0; tr < treeCount; tr++) {
          var tu = (tr + 0.5) / 16;
          var tx = G.util.lerp(slopeX0 + 18, slopeX1 - 18, tu);
          var ty = G.util.lerp(slopeY0, slopeY1, tu);
          drawTree(ctx, tx, ty, 0.9 + (tr % 3) * 0.15);
        }

        // River on right side (color depends on muddiness)
        var mud = isStorm ? Math.max(0.08, (1 - state.veg / 100) * 0.95) : 0.15;
        var rR = Math.round(G.util.lerp(56, 180, mud));
        var rG = Math.round(G.util.lerp(189, 120, mud));
        var rB = Math.round(G.util.lerp(248, 35, mud));
        ctx.fillStyle = 'rgb(' + rR + ',' + rG + ',' + rB + ')';
        ctx.fillRect(slopeX1 - 8, slopeY1 - 4, w - slopeX1 + 8, h - slopeY1 + 4);

        // Muddy runoff particles rolling down slope during storm
        if (isStorm) {
          // Dark clouds
          ctx.fillStyle = '#334155';
          for (var c = 0; c < 4; c++) {
            var cx = w * 0.16 + c * (w * 0.22);
            ctx.beginPath();
            ctx.arc(cx, 38, 28, 0, Math.PI * 2);
            ctx.arc(cx + 24, 34, 24, 0, Math.PI * 2);
            ctx.arc(cx - 22, 40, 20, 0, Math.PI * 2);
            ctx.fill();
          }
          // Heavy rain streaks
          ctx.strokeStyle = 'rgba(224,242,254,0.75)';
          ctx.lineWidth = 1.6;
          for (var r = 0; r < 38; r++) {
            var rx = ((r * 47 + state.t * 30) % w);
            var ry = 55 + ((state.t * 260 + r * 31) % (h * 0.65));
            ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 14); ctx.stroke();
          }
          // Silt runoff
          var siltN = Math.round(mud * 24);
          ctx.fillStyle = '#78350f';
          for (var s = 0; s < siltN; s++) {
            var su = ((state.t * 0.45 + s / Math.max(1, siltN)) % 1);
            var sx = G.util.lerp(slopeX0 + 20, slopeX1 + 10, su);
            var sy = G.util.lerp(slopeY0 + 6, slopeY1 + 6, su) + Math.sin(s * 5) * 4;
            ctx.beginPath(); ctx.arc(sx, sy, 3.2, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          // Sun
          ctx.fillStyle = '#facc15';
          ctx.beginPath(); ctx.arc(w - 60, 48, 22, 0, Math.PI * 2); ctx.fill();
        }

        // HUD meter top-left
        drawRoundedRect(ctx, 14, 14, 185, 62, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fill();
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'left';
        var lossPct = isStorm ? Math.round(mud * 100) : 5;
        ctx.fillStyle = lossPct > 55 ? '#dc2626' : (lossPct > 25 ? '#d97706' : '#16a34a');
        ctx.fillText('水土流失强度：' + lossPct + '%', 24, 38);
        ctx.fillStyle = '#334155';
        ctx.font = '12px ' + FONT;
        ctx.fillText('沟壑侵蚀深度：' + Math.round(state.gully * 100) + '%', 24, 60);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText(mud > 0.45 ? '浑浊的黄河水' : '清澈的河水', slopeX1 + (w - slopeX1) / 2, slopeY1 + 30);
      }

      // ---- Step 3: Control Measures ----
      function drawControl(w, h) {
        var sky = ctx.createLinearGradient(0, 0, 0, h * 0.5);
        sky.addColorStop(0, '#bae6fd');
        sky.addColorStop(1, '#f0f9ff');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#1e3a5f';
        ctx.font = 'bold ' + (w < 460 ? 14 : 16) + 'px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('黄土高原水土保持综合治理示意图', w / 2, 26);

        // 3 zones: Steep slope (left), Gentle slope (mid), Valley/Gully + River (right)
        var x0 = 0, x1 = w * 0.32, x2 = w * 0.64, x3 = w * 0.80;
        var y0 = h * 0.26, y1 = h * 0.56, y2 = h * 0.72, y3 = h * 0.82;

        // Base hill
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.lineTo(w, y3);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fillStyle = '#d4a359';
        ctx.fill();

        // 1. Steep slope trees
        if (state.cTrees) {
          for (var i = 0; i < 8; i++) {
            var u = (i + 0.5) / 8;
            drawTree(ctx, G.util.lerp(x0 + 14, x1 - 10, u), G.util.lerp(y0, y1, u), 1.0);
          }
          drawBadge(ctx, (x0 + x1) / 2, y0 + 28, '陡坡：植树种草', '#16a34a');
        } else {
          drawBadge(ctx, (x0 + x1) / 2, y0 + 28, '陡坡（光秃易冲刷）', '#dc2626');
        }

        // 2. Gentle slope terraces
        if (state.cTerrace) {
          var steps = 5;
          ctx.fillStyle = '#4ade80';
          ctx.strokeStyle = '#15803d';
          ctx.lineWidth = 1.5;
          for (var s = 0; s < steps; s++) {
            var sx = G.util.lerp(x1, x2, s / steps);
            var sw = (x2 - x1) / steps;
            var sy = G.util.lerp(y1, y2, s / steps);
            ctx.fillRect(sx, sy - 6, sw, 10);
            ctx.strokeRect(sx, sy - 6, sw, 10);
          }
          drawBadge(ctx, (x1 + x2) / 2, y1 - 14, '缓坡：修筑梯田', '#ca8a04');
        } else {
          drawBadge(ctx, (x1 + x2) / 2, y1 - 14, '缓坡（未修梯田）', '#b45309');
        }

        // 3. Valley check dam
        var damX = (x2 + x3) / 2;
        if (state.cDam) {
          // Flat fertile land behind dam
          ctx.fillStyle = '#86efac';
          ctx.fillRect(x2, y2 + 4, damX - x2 + 12, 16);
          // Stone dam wall
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.moveTo(damX + 8, y2 - 6);
          ctx.lineTo(damX + 20, y2 - 6);
          ctx.lineTo(damX + 28, y3 + 6);
          ctx.lineTo(damX + 4, y3 + 6);
          ctx.closePath();
          ctx.fill();
          drawBadge(ctx, damX + 10, y2 - 22, '沟谷：打坝淤地', '#0284c7');
        } else {
          drawBadge(ctx, damX + 10, y2 - 22, '沟谷（泥沙直下）', '#dc2626');
        }

        // River water clarity reflects how many measures are enabled
        var score = (state.cTrees ? 1 : 0) + (state.cTerrace ? 1 : 0) + (state.cDam ? 1 : 0);
        var mud = 1 - score / 3;
        var rR = Math.round(G.util.lerp(56, 185, mud));
        var rG = Math.round(G.util.lerp(189, 125, mud));
        var rB = Math.round(G.util.lerp(248, 40, mud));
        ctx.fillStyle = 'rgb(' + rR + ',' + rG + ',' + rB + ')';
        ctx.fillRect(x3 - 4, y3 - 2, w - x3 + 4, h - y3 + 2);

        // Gentle rain to demonstrate effect
        ctx.strokeStyle = 'rgba(56,189,248,0.55)';
        ctx.lineWidth = 1.4;
        for (var r = 0; r < 22; r++) {
          var rx = ((r * 53) % (w * 0.85));
          var ry = 42 + ((state.t * 180 + r * 29) % (h * 0.55));
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 10); ctx.stroke();
        }

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText(score === 3 ? '清澈入河' : (score === 0 ? '泥沙滚滚' : '含沙减少'), x3 + (w - x3) / 2, y3 + 28);
      }

      function drawBadge(ctx, cx, cy, txt, bg) {
        ctx.save();
        ctx.font = 'bold 12px ' + FONT;
        var tw = ctx.measureText(txt).width + 14;
        drawRoundedRect(ctx, cx - tw / 2, cy - 11, tw, 22, 6);
        ctx.fillStyle = bg; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
        ctx.fillText(txt, cx, cy + 4);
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

        if (state.playing) {
          state.t += dt;
          if (curStep === 'formation' && state.deposit < 1) {
            state.deposit = Math.min(1, state.deposit + dt * (state.windPower / 320));
          }
          if (curStep === 'erosion' && state.storm) {
            var rate = Math.max(0, (1 - state.veg / 85)) * 0.14;
            state.gully = Math.min(1, state.gully + dt * rate);
          }
        }

        ctx.clearRect(0, 0, cv.w, cv.h);
        if (curStep === 'formation') drawFormation(cv.w, cv.h);
        else if (curStep === 'erosion') drawErosion(cv.w, cv.h);
        else drawControl(cv.w, cv.h);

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
