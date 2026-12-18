(function () {
  var G = window.GEO;
  if (!G || !G.anims) return;

  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';

  var STEPS = [
    { id: 'transport', label: '交通运输与铁路' },
    { id: 'agri', label: '农业分布' },
    { id: 'industry', label: '工业与高新技术' }
  ];

  // 主要铁路干线
  var RAILS = [
    { id: 'jh', name: '京哈—京广线', col: '#e11d48', pts: [[126.6, 45.8], [123.4, 41.8], [116.4, 39.9], [114.5, 38.0], [113.6, 34.8], [114.3, 30.6], [113.1, 27.8], [113.3, 23.1]], desc: '我国南北大动脉：哈尔滨—北京—郑州—武汉—株洲—广州。' },
    { id: 'jhu', name: '京沪线', col: '#2563eb', pts: [[116.4, 39.9], [117.2, 39.1], [117.0, 36.7], [117.2, 34.3], [118.8, 32.1], [121.5, 31.2]], desc: '连接北京与上海，途经天津、济南、徐州、南京，客货最繁忙！' },
    { id: 'jj', name: '京九线', col: '#7c3aed', pts: [[116.4, 39.9], [115.6, 34.4], [115.9, 28.7], [114.1, 22.3]], desc: '北京直通香港九龙，促进革命老区与港澳地区经济联系。' },
    { id: 'lh', name: '陇海—兰新线', col: '#d97706', pts: [[119.2, 34.6], [117.2, 34.3], [113.6, 34.8], [108.9, 34.3], [103.8, 36.1], [94.7, 40.1], [87.6, 43.8]], desc: '我国东西大动脉（连云港—徐州—郑州—西安—兰州—乌鲁木齐），连接亚欧大陆桥！' },
    { id: 'hk', name: '沪昆线', col: '#16a34a', pts: [[121.5, 31.2], [120.2, 30.3], [115.9, 28.7], [113.1, 27.8], [106.7, 26.6], [102.7, 25.0]], desc: '南方东西大干线：上海—杭州—南昌—株洲—贵阳—昆明。' }
  ];

  var HUBS = [
    { name: '北京', lon: 116.4, lat: 39.9, dx: 0, dy: -12, desc: '全国最大铁路枢纽，京哈、京广、京沪、京九等干线交汇。' },
    { name: '郑州', lon: 113.6, lat: 34.8, dx: -16, dy: -10, desc: '京广线与陇海线交汇的“中原铁路心脏”。' },
    { name: '徐州', lon: 117.2, lat: 34.3, dx: 18, dy: -8, desc: '京沪线与陇海线交汇的重要枢纽。' },
    { name: '株洲', lon: 113.1, lat: 27.8, dx: -18, dy: 14, desc: '京广线与沪昆线交汇，“火车拉来的城市”。' },
    { name: '兰州', lon: 103.8, lat: 36.1, dx: -16, dy: 14, desc: '陇海、兰新、包兰、兰青线交汇的西北枢纽。' },
    { name: '上海', lon: 121.5, lat: 31.2, dx: 18, dy: 6, desc: '京沪线与沪昆线起点，海陆联运大枢纽。' }
  ];

  var MODES = [
    { id: 'air', name: '✈️ 航空', speed: 95, cap: 20, cost: 95, col: '#0284c7', feat: '速度最快，运价最高，适合急需、贵重、远途物品' },
    { id: 'rail', name: '🚆 铁路', speed: 70, cap: 80, cost: 45, col: '#e11d48', feat: '运量大、速度较快、运费较低，适合中长途大宗货物和客运' },
    { id: 'road', name: '🚚 公路', speed: 58, cap: 35, cost: 65, col: '#d97706', feat: '最机动灵活，“门到门”服务，适合短途运输' },
    { id: 'water', name: '🚢 水运', speed: 25, cap: 95, cost: 20, col: '#2563eb', feat: '运量最大、运费最便宜，但速度慢，适合大宗笨重货物' },
    { id: 'pipe', name: '🛢️ 管道', speed: 45, cap: 85, cost: 30, col: '#7c3aed', feat: '连续性强、损耗小，专门运输石油和天然气' }
  ];

  var SCENARIOS = [
    { text: '把新疆塔里木的天然气源源不断送到上海', best: 'pipe' },
    { text: '把急救药品从北京火速送到拉萨', best: 'air' },
    { text: '把5万吨铁矿石从上海沿长江运到武汉', best: 'water' },
    { text: '把1000吨煤炭从山西运到秦皇岛港', best: 'rail' },
    { text: '把郊区新鲜蔬菜每天清晨送到市区菜市场', best: 'road' }
  ];

  var LINE_400 = [[122.5, 51], [120.5, 47], [117.5, 42.5], [113, 39.5], [108, 37.5], [103.5, 36], [99, 34], [93, 31], [89, 29.5]];
  var LINE_QH = [[104.5, 33.8], [109, 33.8], [113, 33.2], [116.5, 32.8], [120, 33.8]];

  var AGRI_ZONES = [
    { id: 'db', name: '东北旱地', lon: 125.0, lat: 45.2, rx: 3.8, ry: 3.2, col: '#f59e0b', desc: '一年一熟：春小麦、玉米、大豆、甜菜（我国最大商品粮基地）。' },
    { id: 'hb', name: '华北旱地', lon: 115.6, lat: 36.8, rx: 3.3, ry: 2.8, col: '#eab308', desc: '两年三熟或一年两熟：冬小麦、玉米、棉花、花生。' },
    { id: 'nf', name: '南方水田', lon: 114.2, lat: 28.0, rx: 6.2, ry: 3.6, col: '#22c55e', desc: '一年两熟到三熟：水稻、油菜、甘蔗、茶叶，典型“南稻北麦”！' },
    { id: 'nmg', name: '内蒙古牧区', lon: 113.0, lat: 43.2, rx: 5.5, ry: 2.1, col: '#84cc16', desc: '四大牧区之一：三河马、三河牛、呼伦贝尔大草原。' },
    { id: 'xj', name: '新疆牧区', lon: 84.5, lat: 42.8, rx: 5.8, ry: 2.5, col: '#a3e635', desc: '四大牧区之一：新疆细毛羊、伊犁马（山地牧场）。' },
    { id: 'qh', name: '青海牧区', lon: 96.2, lat: 35.5, rx: 4.0, ry: 2.0, col: '#65a30d', desc: '四大牧区之一：高寒牧场，饲养青海牦牛。' },
    { id: 'xz', name: '西藏牧区', lon: 87.5, lat: 31.2, rx: 6.0, ry: 2.4, col: '#4d7c0f', desc: '四大牧区之一：藏牦牛、藏绵羊、藏山羊。' }
  ];

  var IND_BASES = [
    { id: 'lzn', name: '辽中南工业基地', lon: 123.2, lat: 41.2, col: '#64748b', desc: '我国著名的【重工业基地】，煤铁石油资源丰富、海陆交通便利（沈阳、大连、鞍山）。' },
    { id: 'jjt', name: '京津唐工业基地', lon: 117.0, lat: 39.4, col: '#2563eb', desc: '北方最大的【综合性工业基地】，中关村是“中国硅谷”，高新技术产业发达！' },
    { id: 'csj', name: '长江三角洲基地', lon: 120.6, lat: 31.2, col: '#e11d48', desc: '全国最大的【综合性工业基地】，以上海为核心，科技雄厚、江海联运、市场广阔！' },
    { id: 'zsj', name: '珠江三角洲基地', lon: 113.4, lat: 22.8, col: '#16a34a', desc: '以【轻工业】为主的综合性工业基地，毗邻港澳、侨乡优势、电子信息产业发达！' }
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

  function drawPolyline(ctx, fit, pts, color, lw, dash) {
    ctx.save();
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var p = fit.project(pts[i][0], pts[i][1]);
      if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    }
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.stroke();
    ctx.restore();
  }

  G.anims.register('economy', {
    title: '中国的经济发展',
    create: function (el, opts) {
      opts = opts || {};
      var curStep = opts.step && STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'transport';

      el.innerHTML = '';
      var root = G.util.el('div', 'an-ec-root');
      root.style.cssText = 'font-family:' + FONT + ';user-select:none;color:#1e2a3a;';

      var tabBar = G.util.el('div', 'an-ec-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);

      var stage = G.util.el('div', 'an-ec-stage');
      stage.style.cssText = 'position:relative;border-radius:14px;overflow:hidden;background:#dff0fd;border:1px solid #cde0f5;';
      root.appendChild(stage);

      var ctrlBar = G.util.el('div', 'an-ec-ctrl');
      ctrlBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px;padding:6px 10px;background:#f5f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrlBar);

      var caption = G.util.el('div', 'an-ec-cap');
      caption.style.cssText = 'margin-top:6px;padding:7px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.45;color:#3d2c00;';
      root.appendChild(caption);

      el.appendChild(root);

      var cv = G.util.canvas(stage, 0.64, 510);
      var ctx = cv.ctx;

      var state = {
        t: 0,
        playing: true,
        // transport
        trSub: 'rail', // 'rail' | 'choose'
        selRail: 'all',
        selHub: null,
        scenIdx: 0,
        pickedMode: null,
        // agri
        selAgri: AGRI_ZONES[2],
        // industry
        selInd: IND_BASES[2],
        showHighTech: true,
        mapFit: null
      };

      function setCaption(txt) { caption.textContent = txt; }

      function renderTabs() {
        tabBar.innerHTML = '';
        STEPS.forEach(function (s) {
          var b = G.util.el('button', '', s.label);
          b.style.cssText = pillStyle(s.id === curStep, '#2563eb');
          b.onclick = function () { curStep = s.id; renderTabs(); renderControls(); };
          tabBar.appendChild(b);
        });
      }

      function renderControls() {
        ctrlBar.innerHTML = '';
        if (curStep === 'transport') {
          var bRail = G.util.el('button', '', '🚄 主要铁路干线网');
          bRail.style.cssText = pillStyle(state.trSub === 'rail', '#2563eb');
          bRail.onclick = function () { state.trSub = 'rail'; renderControls(); };
          ctrlBar.appendChild(bRail);

          var bChoose = G.util.el('button', '', '📦 运输方式选择互动');
          bChoose.style.cssText = pillStyle(state.trSub === 'choose', '#16a34a');
          bChoose.onclick = function () { state.trSub = 'choose'; renderControls(); };
          ctrlBar.appendChild(bChoose);

          if (state.trSub === 'rail') {
            var bAll = G.util.el('button', '', '全部干线');
            bAll.style.cssText = pillStyle(state.selRail === 'all', '#475569');
            bAll.onclick = function () { state.selRail = 'all'; state.selHub = null; renderControls(); };
            ctrlBar.appendChild(bAll);
            RAILS.forEach(function (r) {
              var b = G.util.el('button', '', r.name);
              b.style.cssText = pillStyle(state.selRail === r.id, r.col);
              b.onclick = function () { state.selRail = r.id; state.selHub = null; renderControls(); };
              ctrlBar.appendChild(b);
            });
            if (state.selHub) {
              setCaption('【铁路枢纽：' + state.selHub.name + '】' + state.selHub.desc);
            } else if (state.selRail === 'all') {
              setCaption('我国铁路网东密西疏，形成“八纵八横”高速铁路网！点击上方干线或地图上的铁路枢纽查看详情。');
            } else {
              var rr = RAILS.filter(function (x) { return x.id === state.selRail; })[0];
              setCaption('【' + rr.name + '】' + rr.desc);
            }
          } else {
            MODES.forEach(function (m) {
              var b = G.util.el('button', '', m.name);
              b.style.cssText = pillStyle(state.pickedMode === m.id, m.col);
              b.onclick = function () { state.pickedMode = m.id; renderControls(); };
              ctrlBar.appendChild(b);
            });
            var nextBtn = G.util.el('button', '', '🎲 换个运输任务');
            nextBtn.style.cssText = pillStyle(false);
            nextBtn.onclick = function () { state.scenIdx = (state.scenIdx + 1) % SCENARIOS.length; state.pickedMode = null; renderControls(); };
            ctrlBar.appendChild(nextBtn);

            var sc = SCENARIOS[state.scenIdx];
            if (!state.pickedMode) {
              setCaption('任务：' + sc.text + '。点击上方五种运输方式，选出最合适的一种！');
            } else {
              var pm = MODES.filter(function (x) { return x.id === state.pickedMode; })[0];
              if (state.pickedMode === sc.best) {
                setCaption('🎉 选对啦！' + pm.name + '最合适：' + pm.feat + '。');
              } else {
                var bm = MODES.filter(function (x) { return x.id === sc.best; })[0];
                setCaption('再想想哦~ ' + pm.name + '（' + pm.feat + '），这个任务更推荐【' + bm.name + '】！');
              }
            }
          }
        } else if (curStep === 'agri') {
          AGRI_ZONES.forEach(function (a) {
            var b = G.util.el('button', '', a.name);
            b.style.cssText = pillStyle(state.selAgri && state.selAgri.id === a.id, a.col);
            b.onclick = function () { state.selAgri = a; renderControls(); };
            ctrlBar.appendChild(b);
          });
          setCaption('400mm线分“东耕西牧”，秦岭—淮河分“南稻北麦”。当前【' + state.selAgri.name + '】：' + state.selAgri.desc);
        } else if (curStep === 'industry') {
          IND_BASES.forEach(function (ib) {
            var b = G.util.el('button', '', ib.name);
            b.style.cssText = pillStyle(state.selInd && state.selInd.id === ib.id, ib.col);
            b.onclick = function () { state.selInd = ib; renderControls(); };
            ctrlBar.appendChild(b);
          });
          var htBtn = G.util.el('button', '', state.showHighTech ? '✓ 高新技术产业带' : '○ 高新技术产业带');
          htBtn.style.cssText = pillStyle(state.showHighTech, '#7c3aed');
          htBtn.onclick = function () { state.showHighTech = !state.showHighTech; renderControls(); };
          ctrlBar.appendChild(htBtn);

          setCaption('【' + state.selInd.name + '】' + state.selInd.desc);
        }
      }

      // ---- Draw Transport: Rail Map ----
      function drawRailMap(w, h) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);

        var fit = G.geo.fitFlat('china', { x: 10, y: 10, w: w - 20, h: h - 20 }, [72, 2, 137, 55]);
        state.mapFit = fit;
        G.geo.drawFlat(ctx, 'china', fit, { land: '#f4f1e6', border: 'rgba(90,90,90,0.28)', borderWidth: 0.6 });

        RAILS.forEach(function (r) {
          var active = state.selRail === 'all' || state.selRail === r.id;
          ctx.save();
          ctx.globalAlpha = active ? 1 : 0.18;
          drawPolyline(ctx, fit, r.pts, r.col, active ? 4 : 2.2);
          if (active) {
            // Animated moving train dot along polyline
            var segN = r.pts.length - 1;
            var u = (state.t * 0.22 + (r.id.charCodeAt(0) % 5) * 0.17) % 1;
            var fIdx = u * segN;
            var i0 = Math.min(segN - 1, Math.floor(fIdx));
            var frac = fIdx - i0;
            var p0 = fit.project(r.pts[i0][0], r.pts[i0][1]);
            var p1 = fit.project(r.pts[i0 + 1][0], r.pts[i0 + 1][1]);
            var tx = G.util.lerp(p0[0], p1[0], frac);
            var ty = G.util.lerp(p0[1], p1[1], frac);
            ctx.beginPath(); ctx.arc(tx, ty, 5, 0, Math.PI * 2);
            ctx.fillStyle = '#fff'; ctx.fill();
            ctx.strokeStyle = r.col; ctx.lineWidth = 2.5; ctx.stroke();
          }
          ctx.restore();
        });

        // Hubs
        HUBS.forEach(function (hb) {
          var p = fit.project(hb.lon, hb.lat);
          var isSel = state.selHub && state.selHub.name === hb.name;
          ctx.beginPath(); ctx.arc(p[0], p[1], isSel ? 7 : 5, 0, Math.PI * 2);
          ctx.fillStyle = isSel ? '#dc2626' : '#1e293b'; ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();

          ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'center';
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
          ctx.strokeText(hb.name, p[0] + hb.dx, p[1] + hb.dy);
          ctx.fillStyle = isSel ? '#b91c1c' : '#0f172a';
          ctx.fillText(hb.name, p[0] + hb.dx, p[1] + hb.dy);
        });

        drawRoundedRect(ctx, 12, 12, w < 460 ? 156 : 196, 52, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#1e3a5f'; ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText('“八纵八横”与主要干线', 20, 32);
        ctx.fillStyle = '#475569'; ctx.font = '12px ' + FONT;
        ctx.fillText('特点：东部稠密，西部稀疏', 20, 52);
      }

      // ---- Draw Transport: Interactive Selector ----
      function drawChooseMode(w, h) {
        ctx.fillStyle = '#f0f7ff';
        ctx.fillRect(0, 0, w, h);

        var sc = SCENARIOS[state.scenIdx];
        // Task banner
        drawRoundedRect(ctx, 16, 14, w - 32, 48, 12);
        ctx.fillStyle = '#fff'; ctx.fill();
        ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#1e3a5f';
        ctx.font = 'bold ' + (w < 460 ? 13 : 15) + 'px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('运输任务：' + sc.text, w / 2, 43);

        // Bar comparison for 5 modes (Speed / Capacity / Price)
        var startY = 82;
        var rowH = Math.min(68, (h - startY - 16) / 5);
        var labelW = w < 460 ? 78 : 96;
        var barAreaW = (w - labelW - 40) / 3;

        // Column headers
        ctx.font = 'bold 12px ' + FONT;
        ctx.fillStyle = '#475569';
        ctx.textAlign = 'left';
        ctx.fillText('速度', labelW + 14, startY - 4);
        ctx.fillText('运量', labelW + 14 + barAreaW, startY - 4);
        ctx.fillText('运价', labelW + 14 + barAreaW * 2, startY - 4);

        MODES.forEach(function (m, i) {
          var y = startY + i * rowH + 6;
          var isPicked = state.pickedMode === m.id;
          var isRight = isPicked && m.id === sc.best;

          drawRoundedRect(ctx, 16, y, w - 32, rowH - 10, 10);
          ctx.fillStyle = isRight ? '#dcfce7' : (isPicked ? '#fee2e2' : '#fff');
          ctx.fill();
          ctx.strokeStyle = isRight ? '#16a34a' : (isPicked ? '#dc2626' : '#e2e8f0');
          ctx.lineWidth = isPicked ? 2 : 1;
          ctx.stroke();

          ctx.fillStyle = '#1e293b';
          ctx.font = 'bold 13px ' + FONT;
          ctx.textAlign = 'left';
          ctx.fillText(m.name, 26, y + (rowH - 10) / 2 + 5);

          var vals = [m.speed, m.cap, m.cost];
          var cols = ['#0284c7', '#16a34a', '#f59e0b'];
          vals.forEach(function (v, vi) {
            var bx = labelW + 14 + vi * barAreaW;
            var bw = barAreaW - 18;
            var by = y + (rowH - 10) / 2 - 6;
            ctx.fillStyle = '#e2e8f0';
            drawRoundedRect(ctx, bx, by, bw, 12, 6); ctx.fill();
            ctx.fillStyle = cols[vi];
            drawRoundedRect(ctx, bx, by, Math.max(8, bw * (v / 100)), 12, 6); ctx.fill();
          });
        });
      }

      // ---- Draw Agriculture ----
      function drawAgri(w, h) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);

        var fit = G.geo.fitFlat('china', { x: 10, y: 10, w: w - 20, h: h - 20 }, [72, 2, 137, 55]);
        state.mapFit = fit;
        G.geo.drawFlat(ctx, 'china', fit, { land: '#f6f3e8', border: 'rgba(90,90,90,0.28)', borderWidth: 0.6 });

        AGRI_ZONES.forEach(function (z) {
          var isSel = state.selAgri && state.selAgri.id === z.id;
          var p = fit.project(z.lon, z.lat);
          var rx = Math.max(14, Math.abs(fit.project(z.lon + z.rx, z.lat)[0] - p[0]));
          var ry = Math.max(10, Math.abs(fit.project(z.lon, z.lat + z.ry)[1] - p[1]));
          ctx.save();
          ctx.globalAlpha = isSel ? 0.85 : 0.55;
          ctx.beginPath(); ctx.ellipse(p[0], p[1], rx, ry, 0, 0, Math.PI * 2);
          ctx.fillStyle = z.col; ctx.fill();
          ctx.strokeStyle = isSel ? '#dc2626' : '#fff'; ctx.lineWidth = isSel ? 3 : 1.5; ctx.stroke();

          ctx.globalAlpha = 1;
          ctx.font = (isSel ? 'bold 13px ' : 'bold 11px ') + FONT;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.92)';
          ctx.strokeText(z.name, p[0], p[1] + 4);
          ctx.fillStyle = isSel ? '#b91c1c' : '#1e293b';
          ctx.fillText(z.name, p[0], p[1] + 4);
          ctx.restore();
        });

        drawPolyline(ctx, fit, LINE_400, '#0284c7', 3, [8, 4]);
        drawPolyline(ctx, fit, LINE_QH, '#dc2626', 3);

        drawRoundedRect(ctx, 12, 12, w < 460 ? 154 : 190, 56, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1; ctx.stroke();
        ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'left';
        ctx.fillStyle = '#0284c7'; ctx.fillText('--- 400mm线：东耕西牧', 20, 32);
        ctx.fillStyle = '#dc2626'; ctx.fillText('—— 秦岭-淮河：南稻北麦', 20, 52);
      }

      // ---- Draw Industry ----
      function drawIndustry(w, h) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);

        var fit = G.geo.fitFlat('china', { x: 10, y: 10, w: w - 20, h: h - 20 }, [72, 2, 137, 55]);
        state.mapFit = fit;
        G.geo.drawFlat(ctx, 'china', fit, { land: '#f4f2ec', border: 'rgba(90,90,90,0.28)', borderWidth: 0.6 });

        // High-tech belt highlight along coast
        if (state.showHighTech) {
          var coast = [[122.5, 40.5], [117.5, 39.2], [120.5, 36.2], [121.2, 31.2], [119.5, 26.0], [113.5, 22.8]];
          drawPolyline(ctx, fit, coast, 'rgba(124,58,237,0.32)', 16);
          var zgc = fit.project(116.3, 40.0);
          ctx.font = 'bold 11px ' + FONT; ctx.textAlign = 'right';
          ctx.lineWidth = 3; ctx.strokeStyle = '#fff';
          ctx.strokeText('💡中关村(中国硅谷)', zgc[0] - 12, zgc[1] - 10);
          ctx.fillStyle = '#6d28d9';
          ctx.fillText('💡中关村(中国硅谷)', zgc[0] - 12, zgc[1] - 10);
        }

        IND_BASES.forEach(function (ib) {
          var p = fit.project(ib.lon, ib.lat);
          var isSel = state.selInd && state.selInd.id === ib.id;
          var r = isSel ? 18 + Math.sin(state.t * 5) * 3 : 14;

          ctx.save();
          ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
          ctx.fillStyle = ib.col;
          ctx.globalAlpha = isSel ? 0.88 : 0.65;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = isSel ? '#facc15' : '#fff';
          ctx.lineWidth = isSel ? 3 : 2;
          ctx.stroke();

          ctx.font = 'bold 12px ' + FONT;
          ctx.textAlign = 'left';
          var tx = p[0] + r + 5, ty = p[1] + 4;
          if (ib.id === 'lzn') { tx = p[0] + 18; ty = p[1] - 6; }
          if (ib.id === 'jjt') { tx = p[0] + 18; ty = p[1] + 12; }
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
          ctx.strokeText(ib.name, tx, ty);
          ctx.fillStyle = isSel ? '#b91c1c' : '#0f172a';
          ctx.fillText(ib.name, tx, ty);
          ctx.restore();
        });

        drawRoundedRect(ctx, 12, 12, w < 460 ? 160 : 206, 54, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#1e293b'; ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText('四大工业基地（东部沿海）', 20, 32);
        ctx.fillStyle = '#7c3aed'; ctx.fillText('● 紫色带：高新技术产业集聚区', 20, 52);
      }

      function onPointerDown(e) {
        var rect = cv.canvas.getBoundingClientRect();
        var px = e.clientX - rect.left, py = e.clientY - rect.top;

        if (curStep === 'transport' && state.trSub === 'choose') {
          var startY = 82;
          var rowH = Math.min(68, (cv.h - startY - 16) / 5);
          var idx = Math.floor((py - startY) / rowH);
          if (idx >= 0 && idx < MODES.length) {
            state.pickedMode = MODES[idx].id;
            renderControls();
          }
          return;
        }

        if (!state.mapFit) return;
        if (curStep === 'transport' && state.trSub === 'rail') {
          var bestH = null, bd = 26;
          HUBS.forEach(function (hb) {
            var p = state.mapFit.project(hb.lon, hb.lat);
            var d = Math.hypot(px - p[0], py - p[1]);
            if (d < bd) { bd = d; bestH = hb; }
          });
          if (bestH) { state.selHub = bestH; renderControls(); }
        } else if (curStep === 'agri') {
          var bestA = null, bdA = 50;
          AGRI_ZONES.forEach(function (a) {
            var p = state.mapFit.project(a.lon, a.lat);
            var d = Math.hypot(px - p[0], py - p[1]);
            if (d < bdA) { bdA = d; bestA = a; }
          });
          if (bestA) { state.selAgri = bestA; renderControls(); }
        } else if (curStep === 'industry') {
          var bestI = null, bdI = 40;
          IND_BASES.forEach(function (ib) {
            var p = state.mapFit.project(ib.lon, ib.lat);
            var d = Math.hypot(px - p[0], py - p[1]);
            if (d < bdI) { bdI = d; bestI = ib; }
          });
          if (bestI) { state.selInd = bestI; renderControls(); }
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
        if (state.playing) state.t += dt;

        ctx.clearRect(0, 0, cv.w, cv.h);
        if (curStep === 'transport') {
          if (state.trSub === 'rail') drawRailMap(cv.w, cv.h);
          else drawChooseMode(cv.w, cv.h);
        } else if (curStep === 'agri') drawAgri(cv.w, cv.h);
        else drawIndustry(cv.w, cv.h);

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
