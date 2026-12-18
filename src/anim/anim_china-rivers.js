(function () {
  var G = window.GEO;
  if (!G || !G.anims) return;

  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';

  var STEPS = [
    { id: 'overview', label: '外流区与内流区' },
    { id: 'changjiang', label: '长江干流' },
    { id: 'huanghe', label: '黄河干流' },
    { id: 'hanghe', label: '“地上河”形成' }
  ];

  // 内外流区分界线（大致与大兴安岭-阴山-贺兰山-祁连山东端-巴颜喀拉山-冈底斯山一致）
  var DIVIDE_LINE = [[122, 51], [119.5, 46.5], [116.5, 42.5], [111, 41], [105.8, 39.5], [102, 37.5], [98, 34.5], [93, 33], [88, 30.5], [81, 30.5]];

  // 长江干流精准折线
  var CHANGJIANG = [
    [91.1, 33.4], [94.5, 34.0], [97.2, 33.0], [99.1, 30.5], [100.0, 27.0],
    [101.8, 26.2], [104.6, 28.8], [106.5, 29.6], [108.4, 30.8], [111.3, 30.7], // 宜昌
    [112.9, 29.4], [114.3, 30.6], [116.2, 29.7], // 湖口
    [118.8, 32.1], [121.8, 31.3] // 上海入海口
  ];

  // 黄河干流精准折线（“几”字形）
  var HUANGHE = [
    [95.9, 35.0], [98.5, 34.8], [101.5, 34.3], [102.5, 35.5], [103.8, 36.1], // 兰州
    [105.5, 37.5], [106.5, 38.8], [107.0, 40.7], [109.5, 40.7], [111.2, 40.2], // 河口(托克托)
    [111.0, 38.0], [110.5, 35.5], [110.3, 34.6], [112.4, 34.9], [113.5, 34.9], // 桃花峪
    [115.0, 35.6], [117.0, 36.7], [119.1, 37.8] // 入渤海
  ];

  var OTHER_RIVERS = [
    { id: 'hlj', name: '黑龙江', type: '外流河', ocean: '太平洋', pts: [[121, 53.3], [126, 52.8], [128, 49.5], [131, 47.8], [135, 48.4]], desc: '我国结冰期最长的河流，中俄界河。' },
    { id: 'zj', name: '珠江', type: '外流河', ocean: '太平洋（南海）', pts: [[104.2, 25.0], [107.5, 23.8], [110.5, 23.4], [113.5, 22.8]], desc: '我国汛期最长的河流，水量仅次于长江。' },
    { id: 'ylzb', name: '雅鲁藏布江', type: '外流河', ocean: '印度洋', pts: [[82.5, 30.2], [87, 29.3], [91.5, 29.3], [95, 29.6], [94.8, 28.2]], desc: '注入印度洋，下游有世界最深大峡谷。' },
    { id: 'eqs', name: '额尔齐斯河', type: '外流河', ocean: '北冰洋', pts: [[89.8, 47.2], [87.5, 47.8], [85.6, 48.1]], desc: '我国唯一注入北冰洋的河流！' },
    { id: 'tlm', name: '塔里木河', type: '内流河', ocean: '消失于沙漠', pts: [[77.5, 39.8], [80.5, 40.7], [83.5, 41.2], [86.8, 41.0], [88.4, 39.5]], desc: '我国最长的内流河，河水主要来自高山冰雪融水。' }
  ];

  var CJ_NODES = [
    { name: '唐古拉山(源头)', short: '唐古拉山', lon: 91.1, lat: 33.4, seg: 'up', dx: -6, dy: -12, desc: '发源于青藏高原唐古拉山脉主峰各拉丹冬峰。' },
    { name: '重庆', short: '重庆', lon: 106.5, lat: 29.6, seg: 'up', dx: -8, dy: 16, desc: '上游重要港口城市，山城雾都。' },
    { name: '三峡', short: '三峡', lon: 110.9, lat: 30.8, seg: 'up', dx: -14, dy: -13, desc: '位于二、三级阶梯交界处，世界最大水电站——三峡水利枢纽！' },
    { name: '宜昌(上/中游界)', short: '宜昌', lon: 111.3, lat: 30.7, seg: 'mid', isDiv: true, dx: 0, dy: 18, desc: '湖北宜昌：长江上游与中游的分界点。' },
    { name: '武汉', short: '武汉', lon: 114.3, lat: 30.6, seg: 'mid', dx: 0, dy: -13, desc: '中游最大城市，汉江在此汇入长江。' },
    { name: '湖口(中/下游界)', short: '湖口', lon: 116.2, lat: 29.7, seg: 'down', isDiv: true, dx: 4, dy: 18, desc: '江西湖口（鄱阳湖口）：长江中游与下游的分界点。' },
    { name: '南京', short: '南京', lon: 118.8, lat: 32.1, seg: 'down', dx: -2, dy: -13, desc: '下游江宽水深，航运极其发达，称“黄金水道”。' },
    { name: '上海(入东海)', short: '上海(东海)', lon: 121.8, lat: 31.3, seg: 'down', dx: 22, dy: 14, desc: '长江全长约6300千米，在上海崇明岛附近注入东海。' }
  ];

  var HH_NODES = [
    { name: '巴颜喀拉山(源头)', short: '巴颜喀拉山', lon: 95.9, lat: 35.0, seg: 'up', dx: -10, dy: -13, desc: '发源于青海省巴颜喀拉山北麓。' },
    { name: '宁夏/河套平原', short: '宁夏/河套', lon: 106.8, lat: 39.8, seg: 'up', dx: -16, dy: -13, desc: '“天下黄河富宁夏”，上游引水灌溉形成“塞上江南”。' },
    { name: '河口(上/中游界)', short: '河口(托克托)', lon: 111.2, lat: 40.2, seg: 'mid', isDiv: true, dx: 18, dy: -14, desc: '内蒙古托克托县河口镇：黄河上游与中游的分界点。' },
    { name: '黄土高原', short: '黄土高原', lon: 110.5, lat: 36.8, seg: 'mid', dx: -30, dy: 4, desc: '中游流经黄土高原，水土流失严重，河水含沙量剧增！' },
    { name: '小浪底', short: '小浪底', lon: 112.4, lat: 34.9, seg: 'mid', dx: -14, dy: -14, desc: '著名水利枢纽，通过“调水调沙”减轻下游泥沙淤积。' },
    { name: '桃花峪(中/下游界)', short: '桃花峪', lon: 113.5, lat: 34.9, seg: 'down', isDiv: true, dx: 6, dy: 18, desc: '河南郑州桃花峪：黄河中游与下游的分界点。' },
    { name: '地上河(下游)', short: '地上河', lon: 116.2, lat: 36.2, seg: 'down', dx: 20, dy: 16, desc: '下游进入华北平原，水流变缓泥沙淤积，形成举世闻名的“地上河”！' },
    { name: '入渤海', short: '入渤海', lon: 119.1, lat: 37.8, seg: 'down', dx: 20, dy: -10, desc: '黄河全长约5464千米，呈巨大“几”字形，注入渤海。' }
  ];

  function pillStyle(active, color) {
    var c = color || '#0284c7';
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

  function drawFlowRiver(ctx, fit, pts, color, lw, t, active) {
    ctx.save();
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var p = fit.project(pts[i][0], pts[i][1]);
      if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    if (active) {
      ctx.strokeStyle = 'rgba(255,255,255,0.78)';
      ctx.lineWidth = Math.max(1.5, lw * 0.42);
      ctx.setLineDash([8, 12]);
      ctx.lineDashOffset = -t * 42;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  G.anims.register('china-rivers', {
    title: '中国的河流',
    create: function (el, opts) {
      opts = opts || {};
      var curStep = opts.step && STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'overview';

      el.innerHTML = '';
      var root = G.util.el('div', 'an-cr-root');
      root.style.cssText = 'font-family:' + FONT + ';user-select:none;color:#1e2a3a;';

      var tabBar = G.util.el('div', 'an-cr-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);

      var stage = G.util.el('div', 'an-cr-stage');
      stage.style.cssText = 'position:relative;border-radius:14px;overflow:hidden;background:#dff0fd;border:1px solid #cde0f5;';
      root.appendChild(stage);

      var ctrlBar = G.util.el('div', 'an-cr-ctrl');
      ctrlBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px;padding:6px 10px;background:#f5f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrlBar);

      var caption = G.util.el('div', 'an-cr-cap');
      caption.style.cssText = 'margin-top:6px;padding:7px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.45;color:#3d2c00;';
      root.appendChild(caption);

      el.appendChild(root);

      var cv = G.util.canvas(stage, 0.64, 510);
      var ctx = cv.ctx;

      var state = {
        t: 0,
        playing: true,
        // overview
        selRiver: 'cj',
        // cj / hh segment filter: 'all' | 'up' | 'mid' | 'down'
        cjSeg: 'all',
        hhSeg: 'all',
        selNode: null,
        // hanghe progress 0..100 years
        year: 85,
        mapFit: null
      };

      function setCaption(txt) { caption.textContent = txt; }

      function renderTabs() {
        tabBar.innerHTML = '';
        STEPS.forEach(function (s) {
          var b = G.util.el('button', '', s.label);
          b.style.cssText = pillStyle(s.id === curStep, '#0284c7');
          b.onclick = function () {
            curStep = s.id;
            state.selNode = null;
            if (curStep === 'hanghe') { state.year = 10; state.playing = true; }
            renderTabs();
            renderControls();
          };
          tabBar.appendChild(b);
        });
      }

      function renderControls() {
        ctrlBar.innerHTML = '';
        if (curStep === 'overview') {
          var rlist = [
            { id: 'cj', name: '长江', info: '外流河，注入太平洋（东海），我国第一长河（6300千米）。' },
            { id: 'hh', name: '黄河', info: '外流河，注入太平洋（渤海），我国第二长河（5464千米）。' },
            { id: 'tlm', name: '塔里木河', info: '内流河，我国最长内流河，补给靠高山冰雪融水。' },
            { id: 'eqs', name: '额尔齐斯河', info: '外流河，我国唯一注入北冰洋的河流！' },
            { id: 'ylzb', name: '雅鲁藏布江', info: '外流河，流经西藏注入印度洋。' },
            { id: 'zj', name: '珠江', info: '外流河，我国汛期最长的河流，注入南海。' }
          ];
          rlist.forEach(function (r) {
            var b = G.util.el('button', '', r.name);
            b.style.cssText = pillStyle(state.selRiver === r.id, r.id === 'tlm' ? '#d97706' : '#0284c7');
            b.onclick = function () { state.selRiver = r.id; renderControls(); };
            ctrlBar.appendChild(b);
          });
          var cur = rlist.filter(function (x) { return x.id === state.selRiver; })[0];
          setCaption('外流区占全国面积约2/3，水量超95%。当前【' + cur.name + '】：' + cur.info);
        } else if (curStep === 'changjiang') {
          var segs = [
            { id: 'all', label: '全流域', info: '长江发源于唐古拉山，注入东海，全长约6300千米。宜昌、湖口是上中下游分界点！' },
            { id: 'up', label: '上游（源头→宜昌）', info: '长江上游落差极大、峡谷众多，建有三峡水电站，是“水能宝库”！' },
            { id: 'mid', label: '中游（宜昌→湖口）', info: '长江中游河道弯曲（荆江“九曲回肠”），湖泊众多（洞庭湖、鄱阳湖）。' },
            { id: 'down', label: '下游（湖口→入海口）', info: '长江下游江阔水深、水流平缓，四季通航，被誉为“黄金水道”！' }
          ];
          segs.forEach(function (sg) {
            var b = G.util.el('button', '', sg.label);
            b.style.cssText = pillStyle(state.cjSeg === sg.id, '#0284c7');
            b.onclick = function () { state.cjSeg = sg.id; state.selNode = null; renderControls(); };
            ctrlBar.appendChild(b);
          });
          var sInfo = segs.filter(function (x) { return x.id === state.cjSeg; })[0];
          setCaption(state.selNode ? ('【' + state.selNode.name + '】：' + state.selNode.desc) : sInfo.info);
        } else if (curStep === 'huanghe') {
          var hsegs = [
            { id: 'all', label: '全流域“几”字形', info: '黄河发源于巴颜喀拉山，注入渤海，全长5464千米。河口（内蒙古托克托）、桃花峪是上中下游分界点！' },
            { id: 'up', label: '上游（源头→河口）', info: '黄河上游水能丰富，出青藏高原后塑造了宁夏平原和河套平原（“塞上江南”）。' },
            { id: 'mid', label: '中游（河口→桃花峪）', info: '黄河中游流经黄土高原，水土流失严重，成为世界上含沙量最大的河流！' },
            { id: 'down', label: '下游（桃花峪→入海口）', info: '黄河下游进入华北平原，泥沙大量淤积，河床高出两岸地面，形成“地上河”！' }
          ];
          hsegs.forEach(function (sg) {
            var b = G.util.el('button', '', sg.label);
            b.style.cssText = pillStyle(state.hhSeg === sg.id, '#d97706');
            b.onclick = function () { state.hhSeg = sg.id; state.selNode = null; renderControls(); };
            ctrlBar.appendChild(b);
          });
          var hInfo = hsegs.filter(function (x) { return x.id === state.hhSeg; })[0];
          setCaption(state.selNode ? ('【' + state.selNode.name + '】：' + state.selNode.desc) : hInfo.info);
        } else if (curStep === 'hanghe') {
          var pBtn = G.util.el('button', '', state.playing ? '⏸ 暂停' : '▶ 演示形成');
          pBtn.style.cssText = pillStyle(true, '#16a34a');
          pBtn.onclick = function () {
            if (!state.playing && state.year >= 98) state.year = 5;
            state.playing = !state.playing;
            renderControls();
          };
          ctrlBar.appendChild(pBtn);

          var lbl = G.util.el('span', '', '淤积进程：');
          ctrlBar.appendChild(lbl);
          var rng = G.util.el('input');
          rng.type = 'range'; rng.min = '0'; rng.max = '100'; rng.value = String(Math.round(state.year));
          rng.style.cssText = 'width:150px;cursor:pointer;';
          rng.oninput = function () { state.playing = false; state.year = Number(rng.value); pBtn.textContent = '▶ 演示形成'; updateHangheCaption(); };
          ctrlBar.appendChild(rng);
          state._hhSlider = rng;
          updateHangheCaption();
        }
      }

      function updateHangheCaption() {
        var y = state.year;
        if (y < 30) setCaption('阶段1（初期）：黄河夹带大量黄土高原泥沙进入华北平原，河道变宽、流速减慢，泥沙开始沉积。');
        else if (y < 70) setCaption('阶段2（抬高）：泥沙逐年沉积在河底，河床越来越高，人们为了防洪不得不不断加高两岸大堤！');
        else setCaption('阶段3（地上河形成）：日积月累，河床已高出两岸农田和村庄好几米！治黄根本在于中游黄土高原的水土保持！');
      }

      function drawOverview(w, h) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);
        var fit = G.geo.fitFlat('china', { x: 10, y: 10, w: w - 20, h: h - 20 }, [72, 2, 137, 55]);
        state.mapFit = fit;

        var hl = {};
        G.mapData.china.forEach(function (f) {
          if (f.id === '新疆' || f.id === '青海' || f.id === '西藏' || f.id === '甘肃' || f.id === '内蒙古') hl[f.id] = '#f7ebd2';
          else hl[f.id] = '#dcf2d2';
        });
        G.geo.drawFlat(ctx, 'china', fit, { highlight: hl, border: 'rgba(80,80,80,0.28)', borderWidth: 0.6 });

        // Divide line
        ctx.save();
        ctx.beginPath();
        for (var i = 0; i < DIVIDE_LINE.length; i++) {
          var p = fit.project(DIVIDE_LINE[i][0], DIVIDE_LINE[i][1]);
          if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
        }
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([7, 5]);
        ctx.stroke();
        ctx.restore();

        // Draw rivers
        drawFlowRiver(ctx, fit, CHANGJIANG, state.selRiver === 'cj' ? '#0284c7' : '#38bdf8', state.selRiver === 'cj' ? 5 : 3, state.t, state.selRiver === 'cj');
        drawFlowRiver(ctx, fit, HUANGHE, state.selRiver === 'hh' ? '#d97706' : '#f59e0b', state.selRiver === 'hh' ? 5 : 3, state.t, state.selRiver === 'hh');
        OTHER_RIVERS.forEach(function (r) {
          var sel = state.selRiver === r.id;
          var col = r.id === 'tlm' ? (sel ? '#b45309' : '#d97706') : (sel ? '#0284c7' : '#38bdf8');
          drawFlowRiver(ctx, fit, r.pts, col, sel ? 4.8 : 2.6, state.t, sel);
          var mp = fit.project(r.pts[Math.floor(r.pts.length / 2)][0], r.pts[Math.floor(r.pts.length / 2)][1]);
          ctx.font = (sel ? 'bold 13px ' : 'bold 11px ') + FONT;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.92)';
          ctx.strokeText(r.name, mp[0], mp[1] - 6);
          ctx.fillStyle = sel ? '#b91c1c' : '#1e3a5f';
          ctx.fillText(r.name, mp[0], mp[1] - 6);
        });

        // Labels for CJ, HH, Regions
        drawChip(ctx, fit, 108, 30.2, '长江', state.selRiver === 'cj' ? '#0284c7' : 'rgba(255,255,255,0.88)', state.selRiver === 'cj' ? '#fff' : '#0369a1');
        drawChip(ctx, fit, 108.5, 39.2, '黄河', state.selRiver === 'hh' ? '#d97706' : 'rgba(255,255,255,0.88)', state.selRiver === 'hh' ? '#fff' : '#92400e');
        drawChip(ctx, fit, 87, 36.2, '内流区（约1/3）', 'rgba(180,83,9,0.85)', '#fff');
        drawChip(ctx, fit, 115, 26.5, '外流区（约2/3）', 'rgba(22,163,74,0.85)', '#fff');
      }

      function drawSingleRiver(w, h, isCJ) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);
        var fit = G.geo.fitFlat('china', { x: 10, y: 10, w: w - 20, h: h - 20 }, [72, 2, 137, 55]);
        state.mapFit = fit;

        G.geo.drawFlat(ctx, 'china', fit, { land: '#f4f0e4', border: 'rgba(100,100,100,0.28)', borderWidth: 0.6 });

        var pts = isCJ ? CHANGJIANG : HUANGHE;
        var nodes = isCJ ? CJ_NODES : HH_NODES;
        var seg = isCJ ? state.cjSeg : state.hhSeg;
        var divIdx1 = isCJ ? 9 : 9;  // 宜昌 / 河口
        var divIdx2 = isCJ ? 12 : 14; // 湖口 / 桃花峪

        var baseCol = isCJ ? '#0284c7' : '#d97706';
        var dimCol = isCJ ? '#bae6fd' : '#fde68a';

        var segUp = pts.slice(0, divIdx1 + 1);
        var segMid = pts.slice(divIdx1, divIdx2 + 1);
        var segDown = pts.slice(divIdx2);

        drawFlowRiver(ctx, fit, segUp, (seg === 'all' || seg === 'up') ? baseCol : dimCol, (seg === 'all' || seg === 'up') ? 6 : 3.5, state.t, seg === 'all' || seg === 'up');
        drawFlowRiver(ctx, fit, segMid, (seg === 'all' || seg === 'mid') ? (isCJ ? '#0369a1' : '#b45309') : dimCol, (seg === 'all' || seg === 'mid') ? 6 : 3.5, state.t, seg === 'all' || seg === 'mid');
        drawFlowRiver(ctx, fit, segDown, (seg === 'all' || seg === 'down') ? (isCJ ? '#2563eb' : '#ea580c') : dimCol, (seg === 'all' || seg === 'down') ? 6 : 3.5, state.t, seg === 'all' || seg === 'down');

        // Draw nodes
        nodes.forEach(function (nd, idx) {
          var p = fit.project(nd.lon, nd.lat);
          var isSel = state.selNode && state.selNode.name === nd.name;
          ctx.beginPath();
          ctx.arc(p[0], p[1], nd.isDiv ? 7 : 5, 0, Math.PI * 2);
          ctx.fillStyle = nd.isDiv ? '#dc2626' : (isSel ? '#ef4444' : '#fff');
          ctx.fill();
          ctx.strokeStyle = nd.isDiv ? '#fff' : baseCol;
          ctx.lineWidth = 2;
          ctx.stroke();

          var lx = p[0] + (nd.dx || 0);
          var ly = p[1] + (nd.dy || -12);
          var labelTxt = nd.short || nd.name;

          ctx.font = (nd.isDiv || isSel ? 'bold 12px ' : 'bold 11px ') + FONT;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(255,255,255,0.94)';
          ctx.strokeText(labelTxt, lx, ly);
          ctx.fillStyle = nd.isDiv ? '#b91c1c' : '#1e293b';
          ctx.fillText(labelTxt, lx, ly);
        });

        // Info badge top-left
        drawRoundedRect(ctx, 12, 12, w < 460 ? 150 : 185, 50, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = isCJ ? '#0369a1' : '#b45309';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'left';
        ctx.fillText(isCJ ? '长江（约6300千米）' : '黄河（约5464千米）', 20, 32);
        ctx.fillStyle = '#475569';
        ctx.font = '12px ' + FONT;
        ctx.fillText('● 红点为上中下游分界点', 20, 50);
      }

      // ---- Draw Step 4: Hanging River Cross-section ----
      function drawHanghe(w, h) {
        var sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#bae6fd');
        sky.addColorStop(0.65, '#f0f9ff');
        sky.addColorStop(1, '#fef3c7');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        var p = state.year / 100; // 0..1
        var groundY = h * 0.68;
        var cx = w * 0.5;
        var rw = Math.min(w * 0.34, 210); // river width

        // Title
        ctx.fillStyle = '#78350f';
        ctx.font = 'bold ' + (w < 460 ? 14 : 17) + 'px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('黄河下游“地上河”形成剖面演示', cx, 28);

        // Plain ground (left and right)
        ctx.fillStyle = '#86efac';
        ctx.fillRect(0, groundY, w, 12);
        ctx.fillStyle = '#d6b68a';
        ctx.fillRect(0, groundY + 12, w, h - groundY - 12);

        // Houses & trees on plain (below river level!)
        var leftX = cx - rw * 0.5 - Math.min(95, w * 0.18);
        var rightX = cx + rw * 0.5 + Math.min(95, w * 0.18);
        drawHouse(ctx, leftX, groundY);
        drawHouse(ctx, rightX, groundY);
        ctx.font = 'bold 12px ' + FONT;
        ctx.fillStyle = '#166534';
        ctx.textAlign = 'center';
        ctx.fillText('华北平原农田/村庄', leftX, groundY + 32);
        ctx.fillText('两岸地面（海拔较低）', rightX, groundY + 32);

        // Sediment height rises from groundY + 38 up to groundY - 58
        var bedStart = groundY + 38;
        var bedY = G.util.lerp(bedStart, groundY - 52, p);
        var waterDepth = 32;
        var waterY = bedY - waterDepth;
        var leveeTop = waterY - 16;

        // Original channel trench
        ctx.fillStyle = '#c49a6c';
        ctx.fillRect(cx - rw * 0.5, groundY, rw, 50);

        // Deposited yellow silt layers
        ctx.fillStyle = '#d99b43';
        ctx.fillRect(cx - rw * 0.5, bedY, rw, (bedStart + 12) - bedY);
        // Silt dots
        ctx.fillStyle = 'rgba(120, 53, 15, 0.35)';
        for (var i = 0; i < 28; i++) {
          var sx = cx - rw * 0.45 + ((i * 37) % Math.max(10, rw * 0.9));
          var sy = bedY + 5 + ((i * 23) % Math.max(8, (bedStart - bedY) + 4));
          ctx.beginPath(); ctx.arc(sx, sy, 2, 0, Math.PI * 2); ctx.fill();
        }

        // Yellow river water with animated surface wave
        ctx.beginPath();
        ctx.moveTo(cx - rw * 0.5, bedY);
        ctx.lineTo(cx - rw * 0.5, waterY);
        for (var wx = -rw * 0.5; wx <= rw * 0.5; wx += 10) {
          ctx.lineTo(cx + wx, waterY + Math.sin(wx * 0.08 + state.t * 4) * 2.5);
        }
        ctx.lineTo(cx + rw * 0.5, bedY);
        ctx.closePath();
        ctx.fillStyle = '#eab308';
        ctx.fill();

        // Falling silt particles inside water
        ctx.fillStyle = '#92400e';
        for (var k = 0; k < 12; k++) {
          var px = cx - rw * 0.4 + ((k * 29 + state.t * 18) % (rw * 0.8));
          var py = waterY + 4 + ((state.t * 22 + k * 11) % (waterDepth - 6));
          ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
        }

        // Left & Right Levees (raised dynamically with bedY)
        var leveeBaseW = 46 + p * 34;
        ctx.fillStyle = '#78716c';
        // Left levee
        ctx.beginPath();
        ctx.moveTo(cx - rw * 0.5, groundY + 12);
        ctx.lineTo(cx - rw * 0.5 - leveeBaseW, groundY + 12);
        ctx.lineTo(cx - rw * 0.5 - 12, leveeTop);
        ctx.lineTo(cx - rw * 0.5, leveeTop);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#44403c'; ctx.lineWidth = 1.5; ctx.stroke();

        // Right levee
        ctx.beginPath();
        ctx.moveTo(cx + rw * 0.5, groundY + 12);
        ctx.lineTo(cx + rw * 0.5 + leveeBaseW, groundY + 12);
        ctx.lineTo(cx + rw * 0.5 + 12, leveeTop);
        ctx.lineTo(cx + rw * 0.5, leveeTop);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Annotations
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('黄河水面', cx, waterY + 18);
        ctx.fillStyle = '#78350f';
        ctx.fillText('不断淤积的泥沙河床', cx, Math.min(groundY + 34, bedY + 18));

        // Height diff arrow when bedY < groundY
        if (bedY < groundY - 4) {
          var ax = rightX + 34;
          if (ax < w - 58) {
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(ax, groundY); ctx.lineTo(ax, bedY); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(ax - 5, groundY); ctx.lineTo(ax + 5, groundY); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(ax - 5, bedY); ctx.lineTo(ax + 5, bedY); ctx.stroke();
            ctx.fillStyle = '#dc2626';
            ctx.font = 'bold 12px ' + FONT;
            ctx.textAlign = 'left';
            var meters = Math.round(((groundY - bedY) / 52) * 7);
            ctx.fillText('河床高出地面', ax + 6, (groundY + bedY) / 2 - 4);
            ctx.fillText('约 ' + Math.max(1, meters) + ' 米!', ax + 6, (groundY + bedY) / 2 + 12);
          }
        }

        // Levee label
        ctx.fillStyle = '#334155';
        ctx.font = 'bold 12px ' + FONT;
        ctx.textAlign = 'right';
        ctx.fillText('加高的大堤 ➡', cx - rw * 0.5 - 16, leveeTop + 6);
      }

      function drawHouse(ctx, x, y) {
        ctx.save();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x - 16, y - 22, 32, 22);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.2;
        ctx.strokeRect(x - 16, y - 22, 32, 22);
        // Roof
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(x - 20, y - 22);
        ctx.lineTo(x, y - 36);
        ctx.lineTo(x + 20, y - 22);
        ctx.closePath();
        ctx.fill();
        // Door
        ctx.fillStyle = '#92400e';
        ctx.fillRect(x - 4, y - 12, 8, 12);
        ctx.restore();
      }

      function drawChip(ctx, fit, lon, lat, text, bg, fg) {
        var p = fit.project(lon, lat);
        ctx.save();
        ctx.font = 'bold 12px ' + FONT;
        var tw = ctx.measureText(text).width + 12;
        drawRoundedRect(ctx, p[0] - tw / 2, p[1] - 11, tw, 22, 6);
        ctx.fillStyle = bg; ctx.fill();
        ctx.fillStyle = fg; ctx.textAlign = 'center';
        ctx.fillText(text, p[0], p[1] + 4);
        ctx.restore();
      }

      function onPointerDown(e) {
        if (!state.mapFit) return;
        var rect = cv.canvas.getBoundingClientRect();
        var px = e.clientX - rect.left, py = e.clientY - rect.top;

        if (curStep === 'changjiang' || curStep === 'huanghe') {
          var nodes = curStep === 'changjiang' ? CJ_NODES : HH_NODES;
          var best = null, bd = 28;
          nodes.forEach(function (nd) {
            var p = state.mapFit.project(nd.lon, nd.lat);
            var d = Math.hypot(px - p[0], py - p[1]);
            if (d < bd) { bd = d; best = nd; }
          });
          if (best) {
            state.selNode = best;
            setCaption('【' + best.name + '】：' + best.desc);
          }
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
          if (curStep === 'hanghe' && state.year < 100) {
            state.year = Math.min(100, state.year + dt * 16);
            if (state._hhSlider) state._hhSlider.value = String(Math.round(state.year));
            updateHangheCaption();
          }
        }

        ctx.clearRect(0, 0, cv.w, cv.h);
        if (curStep === 'overview') drawOverview(cv.w, cv.h);
        else if (curStep === 'changjiang') drawSingleRiver(cv.w, cv.h, true);
        else if (curStep === 'huanghe') drawSingleRiver(cv.w, cv.h, false);
        else drawHanghe(cv.w, cv.h);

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
