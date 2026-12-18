(function () {
  var G = window.GEO;
  if (!G || !G.anims) return;

  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';

  var STEPS = [
    { id: 'divide', label: '四大区域与三条界线' },
    { id: 'compare', label: '自然与农业特点对比' }
  ];

  // 四大地理区域省级归属着色
  var REGION_PROVS = {
    // 北方地区
    '黑龙江': 'north', '吉林': 'north', '辽宁': 'north', '北京': 'north', '天津': 'north',
    '河北': 'north', '山西': 'north', '山东': 'north', '河南': 'north', '陕西': 'north',
    // 南方地区
    '江苏': 'south', '上海': 'south', '浙江': 'south', '安徽': 'south', '江西': 'south',
    '湖北': 'south', '湖南': 'south', '福建': 'south', '广东': 'south', '广西': 'south',
    '海南': 'south', '四川': 'south', '重庆': 'south', '贵州': 'south', '云南': 'south',
    '香港': 'south', '澳门': 'south', '台湾': 'south',
    // 西北地区
    '内蒙古': 'nw', '宁夏': 'nw', '甘肃': 'nw', '新疆': 'nw',
    // 青藏地区
    '西藏': 'qt', '青海': 'qt'
  };

  var REGIONS = [
    {
      id: 'north', name: '北方地区', col: '#f59e0b', fill: '#fde68a', lon: 117.5, lat: 39.5,
      climate: '温带季风气候（冬冷夏热）', terrain: '平原、高原为主（东北/华北/黄土）',
      agri: '旱地为主；小麦、玉米、大豆、苹果', house: '墙厚屋顶较平、注意防寒保暖'
    },
    {
      id: 'south', name: '南方地区', col: '#16a34a', fill: '#bbf7d0', lon: 113.2, lat: 27.5,
      climate: '亚热带/热带季风气候（湿热）', terrain: '丘陵、平原、盆地、高原交错',
      agri: '水田为主；水稻、油菜、甘蔗、柑橘', house: '屋顶坡度大（利于排水）、通风散热'
    },
    {
      id: 'nw', name: '西北地区', col: '#d97706', fill: '#fed7aa', lon: 93.5, lat: 41.8,
      climate: '温带大陆性气候（干旱少雨）', terrain: '高原、盆地为主（内蒙古/塔里木）',
      agri: '畜牧业为主，灌溉/绿洲农业（瓜果甜）', house: '蒙古包、平顶土坯房（晾房）'
    },
    {
      id: 'qt', name: '青藏地区', col: '#7c3aed', fill: '#ddd6fe', lon: 89.5, lat: 32.8,
      climate: '高原山地气候（高寒、日照强）', terrain: '青藏高原（世界屋脊，4000米+）',
      agri: '高寒牧业（牦牛）、河谷农业（青稞）', house: '碉房、牛毛帐篷（藏袍适应大温差）'
    }
  ];

  var BOUNDARIES = [
    {
      id: 'qh', name: '① 秦岭—淮河线', col: '#dc2626', factor: '气候（气温与降水）',
      pts: [[104.5, 33.8], [109, 33.8], [113, 33.2], [116.5, 32.8], [120, 33.8]],
      desc: '北方地区与南方地区的分界线：大致与1月0℃等温线、800mm等降水量线一致，主导因素是【气候】！'
    },
    {
      id: 'r400', name: '② 400mm等降水量线', col: '#0284c7', factor: '夏季风 / 降水',
      pts: [[122.5, 51], [120.5, 47], [117.5, 42.5], [112, 41.2], [106, 39.2], [103.5, 36.2]],
      desc: '北方地区与西北地区的分界线：大致沿大兴安岭—阴山—贺兰山（400mm等降水量线），主导因素是【降水/夏季风】！'
    },
    {
      id: 'step1', name: '③ 青藏高原边缘线', col: '#7c3aed', factor: '地势 / 地形',
      pts: [[76, 37], [84, 36.5], [92, 36.2], [94.5, 39], [102.5, 36.8], [99.8, 33], [99.5, 29], [100.5, 25]],
      desc: '青藏地区与其他三区的分界线：大致沿昆仑山—祁连山—横断山（第一、二级阶梯界线），主导因素是【地势/地形】！'
    }
  ];

  function pillStyle(active, color) {
    var c = color || '#2563eb';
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

  function drawAnimatedLine(ctx, fit, pts, color, lw, progress) {
    if (progress <= 0) return;
    ctx.save();
    ctx.beginPath();
    var total = pts.length - 1;
    var segLimit = progress * total;
    for (var i = 0; i < total; i++) {
      var p0 = fit.project(pts[i][0], pts[i][1]);
      var p1 = fit.project(pts[i + 1][0], pts[i + 1][1]);
      if (i === 0) ctx.moveTo(p0[0], p0[1]);
      if (segLimit >= i + 1) {
        ctx.lineTo(p1[0], p1[1]);
      } else if (segLimit > i) {
        var frac = segLimit - i;
        ctx.lineTo(G.util.lerp(p0[0], p1[0], frac), G.util.lerp(p0[1], p1[1], frac));
        break;
      } else break;
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  G.anims.register('regions', {
    title: '中国的四大地理区域',
    create: function (el, opts) {
      opts = opts || {};
      var curStep = opts.step && STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'divide';

      el.innerHTML = '';
      var root = G.util.el('div', 'an-rg-root');
      root.style.cssText = 'font-family:' + FONT + ';user-select:none;color:#1e2a3a;';

      var tabBar = G.util.el('div', 'an-rg-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);

      var stage = G.util.el('div', 'an-rg-stage');
      stage.style.cssText = 'position:relative;border-radius:14px;overflow:hidden;background:#dff0fd;border:1px solid #cde0f5;';
      root.appendChild(stage);

      var ctrlBar = G.util.el('div', 'an-rg-ctrl');
      ctrlBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px;padding:6px 10px;background:#f5f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrlBar);

      var caption = G.util.el('div', 'an-rg-cap');
      caption.style.cssText = 'margin-top:6px;padding:7px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.45;color:#3d2c00;';
      root.appendChild(caption);

      el.appendChild(root);

      var cv = G.util.canvas(stage, 0.64, 510);
      var ctx = cv.ctx;

      var state = {
        t: 0,
        playing: true,
        // divide
        reveal: 3.0, // 0..3 (each integer reveals one boundary)
        selBound: 'all', // 'all' | 'qh' | 'r400' | 'step1'
        // compare
        selReg: REGIONS[0],
        mapFit: null
      };

      function setCaption(txt) { caption.textContent = txt; }

      function renderTabs() {
        tabBar.innerHTML = '';
        STEPS.forEach(function (s) {
          var b = G.util.el('button', '', s.label);
          b.style.cssText = pillStyle(s.id === curStep, '#2563eb');
          b.onclick = function () {
            curStep = s.id;
            if (curStep === 'divide') { state.reveal = 0.05; state.playing = true; state.selBound = 'all'; }
            renderTabs();
            renderControls();
          };
          tabBar.appendChild(b);
        });
      }

      function renderControls() {
        ctrlBar.innerHTML = '';
        if (curStep === 'divide') {
          var replay = G.util.el('button', '', '▶ 逐条画界线');
          replay.style.cssText = pillStyle(true, '#16a34a');
          replay.onclick = function () { state.selBound = 'all'; state.reveal = 0.02; state.playing = true; renderControls(); };
          ctrlBar.appendChild(replay);

          BOUNDARIES.forEach(function (bd) {
            var b = G.util.el('button', '', bd.name);
            b.style.cssText = pillStyle(state.selBound === bd.id, bd.col);
            b.onclick = function () { state.selBound = bd.id; state.reveal = 3; state.playing = false; renderControls(); };
            ctrlBar.appendChild(b);
          });

          if (state.selBound === 'all') {
            setCaption('三条重要界线把我国划分为北方、南方、西北、青藏四大地理区域！点击上方界线查看主导因素。');
          } else {
            var bb = BOUNDARIES.filter(function (x) { return x.id === state.selBound; })[0];
            setCaption(bb.desc);
          }
        } else {
          REGIONS.forEach(function (rg) {
            var b = G.util.el('button', '', rg.name);
            b.style.cssText = pillStyle(state.selReg && state.selReg.id === rg.id, rg.col);
            b.onclick = function () { state.selReg = rg; renderControls(); };
            ctrlBar.appendChild(b);
          });
          setCaption('点击地图上的四大地理区域，对比气候、地形、农业和传统民居！当前：【' + state.selReg.name + '】' + state.selReg.agri + '。');
        }
      }

      function drawMapBase(w, h, mapBox, highlightRegId) {
        var fit = G.geo.fitFlat('china', mapBox, [72, 2, 137, 55]);
        state.mapFit = fit;

        var fillMap = {};
        REGIONS.forEach(function (r) { fillMap[r.id] = r.fill; });
        var hl = {};
        Object.keys(REGION_PROVS).forEach(function (prov) {
          var rid = REGION_PROVS[prov];
          if (highlightRegId && rid === highlightRegId) {
            var rObj = REGIONS.filter(function (x) { return x.id === rid; })[0];
            hl[prov] = rObj.col;
          } else {
            hl[prov] = fillMap[rid];
          }
        });

        G.geo.drawFlat(ctx, 'china', fit, { highlight: hl, border: 'rgba(60,60,60,0.32)', borderWidth: 0.6 });
        return fit;
      }

      function drawDivide(w, h) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);

        var fit = drawMapBase(w, h, { x: 10, y: 10, w: w - 20, h: h - 20 }, null);

        // Draw 3 boundaries sequentially
        BOUNDARIES.forEach(function (bd, idx) {
          var prog = Math.max(0, Math.min(1, state.reveal - idx));
          var isSel = state.selBound === 'all' || state.selBound === bd.id;
          ctx.save();
          ctx.globalAlpha = isSel ? 1 : 0.2;
          drawAnimatedLine(ctx, fit, bd.pts, bd.col, state.selBound === bd.id ? 6 : 4, prog);
          ctx.restore();
        });

        // Region chips
        REGIONS.forEach(function (r) {
          var p = fit.project(r.lon, r.lat);
          ctx.font = 'bold 13px ' + FONT;
          var tw = ctx.measureText(r.name).width + 14;
          drawRoundedRect(ctx, p[0] - tw / 2, p[1] - 12, tw, 24, 7);
          ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
          ctx.strokeStyle = r.col; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = r.col; ctx.textAlign = 'center';
          ctx.fillText(r.name, p[0], p[1] + 5);
        });

        // Legend box top-left
        drawRoundedRect(ctx, 12, 12, w < 460 ? 156 : 206, 76, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1; ctx.stroke();
        ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'left';
        ctx.fillStyle = '#dc2626'; ctx.fillText('① 秦岭-淮河：气候', 20, 32);
        ctx.fillStyle = '#0284c7'; ctx.fillText('② 400mm线：降水/夏季风', 20, 52);
        ctx.fillStyle = '#7c3aed'; ctx.fillText('③ 3000米线：地势/地形', 20, 72);
      }

      function drawCompare(w, h) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);

        var isWide = w >= 540;
        var mapBox = isWide
          ? { x: 8, y: 8, w: w * 0.58, h: h - 16 }
          : { x: 8, y: 6, w: w - 16, h: h * 0.56 };

        var fit = drawMapBase(w, h, mapBox, state.selReg.id);

        // Region labels on map
        REGIONS.forEach(function (r) {
          var p = fit.project(r.lon, r.lat);
          var isSel = state.selReg.id === r.id;
          ctx.font = 'bold 12px ' + FONT;
          var tw = ctx.measureText(r.name).width + 10;
          drawRoundedRect(ctx, p[0] - tw / 2, p[1] - 10, tw, 20, 6);
          ctx.fillStyle = isSel ? '#1e293b' : 'rgba(255,255,255,0.9)'; ctx.fill();
          ctx.fillStyle = isSel ? '#fff' : '#1e293b'; ctx.textAlign = 'center';
          ctx.fillText(r.name, p[0], p[1] + 4);
        });

        // Info comparison card
        var cx = isWide ? w * 0.60 : 12;
        var cy = isWide ? 18 : h * 0.58;
        var cw = isWide ? w * 0.38 : w - 24;
        var ch = isWide ? h - 36 : h * 0.40;

        drawRoundedRect(ctx, cx, cy, cw, ch, 12);
        ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.fill();
        ctx.strokeStyle = state.selReg.col; ctx.lineWidth = 2.5; ctx.stroke();

        // Card header
        drawRoundedRect(ctx, cx, cy, cw, 34, 10);
        ctx.fillStyle = state.selReg.col; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 15px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText(state.selReg.name + ' 档案', cx + 14, cy + 22);

        var rows = [
          { k: '☀️ 气候', v: state.selReg.climate },
          { k: '⛰️ 地形', v: state.selReg.terrain },
          { k: '🌾 农业', v: state.selReg.agri },
          { k: '🏠 民居', v: state.selReg.house }
        ];
        var rowH = (ch - 44) / 4;
        rows.forEach(function (rw, i) {
          var ry = cy + 44 + i * rowH;
          ctx.fillStyle = '#475569'; ctx.font = 'bold 12px ' + FONT;
          ctx.fillText(rw.k, cx + 12, ry + 12);
          ctx.fillStyle = '#0f172a'; ctx.font = '12px ' + FONT;
          // Wrap text if needed
          var textX = cx + 12;
          var textY = isWide ? ry + 30 : ry + 12;
          var availW = isWide ? cw - 24 : cw - 82;
          if (!isWide) textX = cx + 74;
          drawWrapped(ctx, rw.v, textX, textY, availW, 16);
        });
      }

      function drawWrapped(ctx, text, x, y, maxW, lineH) {
        var line = '', curY = y;
        for (var i = 0; i < text.length; i++) {
          var test = line + text[i];
          if (ctx.measureText(test).width > maxW && line.length > 0) {
            ctx.fillText(line, x, curY);
            line = text[i];
            curY += lineH;
          } else {
            line = test;
          }
        }
        if (line) ctx.fillText(line, x, curY);
      }

      function onPointerDown(e) {
        if (!state.mapFit) return;
        var rect = cv.canvas.getBoundingClientRect();
        var px = e.clientX - rect.left, py = e.clientY - rect.top;
        var best = null, bd = 65;
        REGIONS.forEach(function (r) {
          var p = state.mapFit.project(r.lon, r.lat);
          var d = Math.hypot(px - p[0], py - p[1]);
          if (d < bd) { bd = d; best = r; }
        });
        if (best) {
          state.selReg = best;
          if (curStep === 'compare') renderControls();
          else setCaption('【' + best.name + '】：' + best.climate + '，' + best.agri + '。');
        }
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

        if (state.playing) {
          state.t += dt;
          if (curStep === 'divide' && state.reveal < 3) {
            state.reveal = Math.min(3, state.reveal + dt * 0.9);
          }
        }

        ctx.clearRect(0, 0, cv.w, cv.h);
        if (curStep === 'divide') drawDivide(cv.w, cv.h);
        else drawCompare(cv.w, cv.h);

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
