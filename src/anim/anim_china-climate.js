(function () {
  var G = window.GEO;
  if (!G || !G.anims) return;

  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';

  var STEPS = [
    { id: 'temp', label: '冬夏气温' },
    { id: 'zones', label: '温度带' },
    { id: 'rain', label: '降水与干湿区' },
    { id: 'monsoon', label: '冬夏季风' },
    { id: 'belt', label: '雨带推移' }
  ];

  // 1月 0℃ 等温线（大致沿青藏高原东南缘—秦岭—淮河）
  var ISO_JAN_0 = [[98, 28], [102, 31], [104.5, 33.8], [108.5, 33.8], [112.5, 33.2], [115.5, 32.8], [119.5, 33.8]];
  var ISO_JAN_M16 = [[84, 46], [96, 44], [110, 44], [120, 43], [129, 43]];
  var ISO_JAN_16 = [[100, 22], [108, 22.5], [115, 23], [121, 23.5]];

  // 等降水量线
  var RAIN_800 = [[96, 28], [101, 30.5], [104.5, 33.8], [109, 33.8], [113, 33.2], [116.5, 32.8], [120, 33.8]];
  var RAIN_400 = [[122.5, 51], [120.5, 47], [117.5, 42.5], [113, 39.5], [108, 37.5], [103.5, 36], [99, 34], [93, 31], [89, 29.5]];
  var RAIN_200 = [[109, 42], [106, 39.5], [103, 38.5], [98, 38], [93, 36.5], [86, 34.5], [81, 32]];

  // 季风区与非季风区界线：大兴安岭—阴山—贺兰山—巴颜喀拉山—冈底斯山
  var MONSOON_LINE = [[122.5, 51], [120.5, 47], [117.5, 42.5], [112, 41.2], [106.2, 39.5], [104, 37], [99, 34.5], [94, 33], [88, 30.5], [82, 30.5]];

  // 温度带按省级大致归属着色（再叠高原气候区）
  var ZONE_PROVS = {
    '黑龙江': 'mid', '吉林': 'mid', '辽宁': 'warm', '内蒙古': 'mid', '新疆': 'mid',
    '北京': 'warm', '天津': 'warm', '河北': 'warm', '山西': 'warm', '山东': 'warm',
    '河南': 'warm', '陕西': 'warm', '甘肃': 'mid', '宁夏': 'mid',
    '江苏': 'sub', '上海': 'sub', '浙江': 'sub', '安徽': 'sub', '江西': 'sub',
    '湖北': 'sub', '湖南': 'sub', '四川': 'sub', '重庆': 'sub', '贵州': 'sub',
    '福建': 'sub', '广东': 'sub', '广西': 'sub', '云南': 'sub', '香港': 'sub', '澳门': 'sub', '台湾': 'sub',
    '海南': 'trop',
    '西藏': 'plat', '青海': 'plat'
  };

  var ZONE_INFO = [
    { id: 'cold', name: '寒温带', color: '#60a5fa', lon: 123, lat: 52.2, crop: '一年一熟（春小麦、马铃薯）', desc: '位于黑龙江北部、内蒙古东北部，冬季漫长严寒。' },
    { id: 'mid', name: '中温带', color: '#93c5fd', lon: 118, lat: 45, crop: '一年一熟（春小麦、玉米、大豆、甜菜）', desc: '分布于东北平原、内蒙古高原、准噶尔盆地等。' },
    { id: 'warm', name: '暖温带', color: '#fde047', lon: 114, lat: 37.5, crop: '两年三熟或一年两熟（冬小麦、玉米、苹果）', desc: '分布于华北平原、黄土高原、塔里木盆地等。' },
    { id: 'sub', name: '亚热带', color: '#fb923c', lon: 112.5, lat: 28.5, crop: '一年两熟到三熟（水稻、油菜、柑橘）', desc: '位于秦岭—淮河以南，冬季温和湿润。' },
    { id: 'trop', name: '热带', color: '#ef4444', lon: 109.8, lat: 19.3, crop: '一年三熟（水稻、香蕉、椰子、橡胶）', desc: '分布于海南、滇南、粤南、台南部，全年皆夏。' },
    { id: 'plat', name: '高原气候区', color: '#c084fc', lon: 90, lat: 33.5, crop: '一年一熟（青稞、豌豆）', desc: '青藏高原海拔高，气温低，形成独特高寒气候。' }
  ];

  var DRY_ZONES = [
    { id: 'humid', name: '湿润区', range: '>800mm', color: '#2563eb', lon: 113, lat: 27.5, veg: '森林为主，水田耕作，屋顶坡度大' },
    { id: 'semihumid', name: '半湿润区', range: '400~800mm', color: '#60a5fa', lon: 116, lat: 37.5, veg: '森林草原，旱地为主（华北、东北）' },
    { id: 'semiarid', name: '半干旱区', range: '200~400mm', color: '#f59e0b', lon: 106, lat: 41.5, veg: '草原为主，畜牧业发达（内蒙古等）' },
    { id: 'arid', name: '干旱区', range: '<200mm', color: '#d97706', lon: 85, lat: 40, veg: '荒漠戈壁为主，绿洲农业（新疆等）' }
  ];

  var DRY_PROVS = {
    '黑龙江': '#60a5fa', '吉林': '#60a5fa', '辽宁': '#60a5fa',
    '北京': '#60a5fa', '天津': '#60a5fa', '河北': '#60a5fa', '山西': '#60a5fa', '山东': '#60a5fa', '河南': '#60a5fa', '陕西': '#60a5fa',
    '内蒙古': '#fbbf24', '宁夏': '#fbbf24', '甘肃': '#fbbf24', '青海': '#fbbf24', '西藏': '#fbbf24',
    '新疆': '#f59e0b',
    '江苏': '#3b82f6', '上海': '#3b82f6', '浙江': '#3b82f6', '安徽': '#3b82f6', '江西': '#3b82f6',
    '湖北': '#3b82f6', '湖南': '#3b82f6', '四川': '#3b82f6', '重庆': '#3b82f6', '贵州': '#3b82f6',
    '福建': '#3b82f6', '广东': '#3b82f6', '广西': '#3b82f6', '云南': '#3b82f6', '海南': '#3b82f6',
    '香港': '#3b82f6', '澳门': '#3b82f6', '台湾': '#3b82f6'
  };

  var BELT_MONTHS = [
    { m: 4, lat: 23.5, name: '4~5月：华南雨季', desc: '夏季风刚登陆，雨带停留在华南地区（广东、广西、福建），降水充沛。' },
    { m: 5, lat: 25.0, name: '5月：华南多雨', desc: '华南进入前汛期，江河水位上涨，江南开始多雨。' },
    { m: 6, lat: 30.5, name: '6月：江淮梅雨', desc: '雨带北移至长江中下游和淮河流域，阴雨连绵，正值梅子黄熟，称“梅雨”！' },
    { m: 7, lat: 38.5, name: '7月：华北、东北雨季', desc: '雨带继续北推至华北、东北；此时长江中下游受副高控制，出现炎热“伏旱”。' },
    { m: 8, lat: 41.5, name: '8月：华北、东北盛汛期', desc: '雨带到达最北位置，东北、华北迎来一年中降水最集中的时期。' },
    { m: 9, lat: 31.0, name: '9月：雨带迅速南撤', desc: '北方冷空气增强，夏季风减弱，雨带迅速退回长江以南。' },
    { m: 10, lat: 22.0, name: '10月：退出大陆', desc: '雨带撤出我国大陆，全国大部分地区秋高气爽，雨季结束。' }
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
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.stroke();
    ctx.restore();
  }

  function drawArrowFlow(ctx, fit, pts, color, t, phaseOffset, label) {
    ctx.save();
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var p = fit.project(pts[i][0], pts[i][1]);
      if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.setLineDash([12, 10]);
    ctx.lineDashOffset = -(t * 48 + phaseOffset);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrow head at last segment
    var a = fit.project(pts[pts.length - 2][0], pts[pts.length - 2][1]);
    var b = fit.project(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    var ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(b[0], b[1]);
    ctx.lineTo(b[0] - 12 * Math.cos(ang - 0.45), b[1] - 12 * Math.sin(ang - 0.45));
    ctx.lineTo(b[0] - 12 * Math.cos(ang + 0.45), b[1] - 12 * Math.sin(ang + 0.45));
    ctx.closePath();
    ctx.fill();

    if (label) {
      var s0 = fit.project(pts[0][0], pts[0][1]);
      ctx.font = 'bold 12px ' + FONT;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeText(label, s0[0], s0[1] - 6);
      ctx.fillStyle = color;
      ctx.fillText(label, s0[0], s0[1] - 6);
    }
    ctx.restore();
  }

  G.anims.register('china-climate', {
    title: '中国的气候',
    create: function (el, opts) {
      opts = opts || {};
      var curStep = opts.step && STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'temp';

      el.innerHTML = '';
      var root = G.util.el('div', 'an-cc-root');
      root.style.cssText = 'font-family:' + FONT + ';user-select:none;color:#1e2a3a;';

      var tabBar = G.util.el('div', 'an-cc-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);

      var stage = G.util.el('div', 'an-cc-stage');
      stage.style.cssText = 'position:relative;border-radius:14px;overflow:hidden;background:#dff0fd;border:1px solid #cde0f5;';
      root.appendChild(stage);

      var ctrlBar = G.util.el('div', 'an-cc-ctrl');
      ctrlBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px;padding:6px 10px;background:#f5f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrlBar);

      var caption = G.util.el('div', 'an-cc-cap');
      caption.style.cssText = 'margin-top:6px;padding:7px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.45;color:#3d2c00;';
      root.appendChild(caption);

      el.appendChild(root);

      var cv = G.util.canvas(stage, 0.65, 510);
      var ctx = cv.ctx;

      var state = {
        t: 0,
        playing: true,
        // temp
        season: 'jan', // 'jan' | 'jul'
        // zones
        selZone: ZONE_INFO[3], // 亚热带
        // rain
        rainLayer: 'both', // 'both' | 'lines' | 'dry'
        selDry: DRY_ZONES[0],
        // monsoon
        monsoonMode: 'summer', // 'summer' | 'winter'
        // belt
        monthVal: 6.0, // 4..10
        mapFit: null
      };

      function setCaption(txt) { caption.textContent = txt; }

      function renderTabs() {
        tabBar.innerHTML = '';
        STEPS.forEach(function (s) {
          var b = G.util.el('button', '', s.label);
          b.style.cssText = pillStyle(s.id === curStep, '#0284c7');
          b.onclick = function () { curStep = s.id; renderTabs(); renderControls(); };
          tabBar.appendChild(b);
        });
      }

      function renderControls() {
        ctrlBar.innerHTML = '';
        if (curStep === 'temp') {
          var bJan = G.util.el('button', '', '❄️ 1月（冬季）');
          bJan.style.cssText = pillStyle(state.season === 'jan', '#2563eb');
          bJan.onclick = function () { state.season = 'jan'; renderControls(); };
          ctrlBar.appendChild(bJan);

          var bJul = G.util.el('button', '', '☀️ 7月（夏季）');
          bJul.style.cssText = pillStyle(state.season === 'jul', '#ea580c');
          bJul.onclick = function () { state.season = 'jul'; renderControls(); };
          ctrlBar.appendChild(bJul);

          setCaption(state.season === 'jan'
            ? '冬季（1月）：南北温差很大（近50℃）！0℃等温线大致沿【秦岭—淮河】一线分布。'
            : '夏季（7月）：全国普遍高温（大多20℃以上），只有青藏高原因为海拔高而成为低温中心！');
        } else if (curStep === 'zones') {
          ZONE_INFO.forEach(function (z) {
            var b = G.util.el('button', '', z.name);
            b.style.cssText = pillStyle(state.selZone && state.selZone.id === z.id, z.color);
            b.onclick = function () { state.selZone = z; renderControls(); };
            ctrlBar.appendChild(b);
          });
          if (state.selZone) {
            setCaption('【' + state.selZone.name + '】熟制与作物：' + state.selZone.crop + '。' + state.selZone.desc);
          }
        } else if (curStep === 'rain') {
          var modes = [
            { id: 'both', label: '等降水量线+干湿区' },
            { id: 'lines', label: '仅看800/400/200mm线' },
            { id: 'dry', label: '仅看四大干湿区' }
          ];
          modes.forEach(function (m) {
            var b = G.util.el('button', '', m.label);
            b.style.cssText = pillStyle(state.rainLayer === m.id, '#0284c7');
            b.onclick = function () { state.rainLayer = m.id; renderControls(); };
            ctrlBar.appendChild(b);
          });
          setCaption('我国年降水量空间分布规律：从东南沿海向西北内陆递减！点击地图干湿区查看植被特点（当前：' +
            state.selDry.name + ' ' + state.selDry.range + '，' + state.selDry.veg + '）。');
        } else if (curStep === 'monsoon') {
          var bSum = G.util.el('button', '', '🌊 夏季风（暖湿）');
          bSum.style.cssText = pillStyle(state.monsoonMode === 'summer', '#e11d48');
          bSum.onclick = function () { state.monsoonMode = 'summer'; renderControls(); };
          ctrlBar.appendChild(bSum);

          var bWin = G.util.el('button', '', '❄️ 冬季风（干冷）');
          bWin.style.cssText = pillStyle(state.monsoonMode === 'winter', '#2563eb');
          bWin.onclick = function () { state.monsoonMode = 'winter'; renderControls(); };
          ctrlBar.appendChild(bWin);

          var pBtn = G.util.el('button', '', state.playing ? '⏸ 暂停' : '▶ 播放');
          pBtn.style.cssText = pillStyle(false);
          pBtn.onclick = function () { state.playing = !state.playing; renderControls(); };
          ctrlBar.appendChild(pBtn);

          setCaption(state.monsoonMode === 'summer'
            ? '夏季风来自太平洋（东南季风）和印度洋（西南季风），温暖湿润，给我国东部带来丰沛降水！'
            : '冬季风发源于蒙古—西伯利亚高压，吹偏北风（西北/东北风），寒冷干燥，加剧了我国北方严寒！');
        } else if (curStep === 'belt') {
          var pBtn2 = G.util.el('button', '', state.playing ? '⏸ 暂停' : '▶ 自动推移');
          pBtn2.style.cssText = pillStyle(true, '#16a34a');
          pBtn2.onclick = function () { state.playing = !state.playing; renderControls(); };
          ctrlBar.appendChild(pBtn2);

          var lbl = G.util.el('span', '', '月份：');
          ctrlBar.appendChild(lbl);

          var rng = G.util.el('input');
          rng.type = 'range'; rng.min = '40'; rng.max = '100'; rng.value = String(Math.round(state.monthVal * 10));
          rng.style.cssText = 'width:150px;cursor:pointer;';
          rng.oninput = function () {
            state.playing = false;
            state.monthVal = Number(rng.value) / 10;
            pBtn2.textContent = '▶ 自动推移';
            updateBeltCaption();
          };
          ctrlBar.appendChild(rng);
          state._beltSlider = rng;

          var mBadge = G.util.el('strong', '', Math.round(state.monthVal) + '月');
          mBadge.style.color = '#0284c7';
          ctrlBar.appendChild(mBadge);
          state._beltBadge = mBadge;
          updateBeltCaption();
        }
      }

      function updateBeltCaption() {
        var m = Math.round(state.monthVal);
        var info = BELT_MONTHS[0];
        for (var i = 0; i < BELT_MONTHS.length; i++) {
          if (BELT_MONTHS[i].m === m) info = BELT_MONTHS[i];
        }
        if (state._beltBadge) state._beltBadge.textContent = m + '月';
        setCaption('【' + info.name + '】' + info.desc);
      }

      function getChinaFit(w, h) {
        var fit = G.geo.fitFlat('china', { x: 10, y: 10, w: w - 20, h: h - 20 }, [72, 2, 137, 55]);
        state.mapFit = fit;
        return fit;
      }

      // ---- Draw Temp ----
      function drawTemp(w, h) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);
        var fit = getChinaFit(w, h);

        // Color provinces by January or July temperature feel
        var hl = {};
        if (state.season === 'jan') {
          G.mapData.china.forEach(function (f) {
            var lat = f.center ? f.center[1] : 34;
            if (f.id === '西藏' || f.id === '青海') hl[f.id] = '#93c5fd';
            else if (lat > 43) hl[f.id] = '#3b82f6';
            else if (lat > 33.5) hl[f.id] = '#bae6fd';
            else if (lat > 24) hl[f.id] = '#fde68a';
            else hl[f.id] = '#fb923c';
          });
        } else {
          G.mapData.china.forEach(function (f) {
            if (f.id === '西藏' || f.id === '青海') hl[f.id] = '#93c5fd';
            else if (f.id === '黑龙江') hl[f.id] = '#fde047';
            else hl[f.id] = '#fb923c';
          });
        }

        G.geo.drawFlat(ctx, 'china', fit, { highlight: hl, border: 'rgba(60,60,60,0.3)', borderWidth: 0.6 });

        if (state.season === 'jan') {
          drawPolyline(ctx, fit, ISO_JAN_M16, '#1d4ed8', 2.2, [5, 4]);
          drawPolyline(ctx, fit, ISO_JAN_16, '#ea580c', 2.2, [5, 4]);
          // Highlight 0℃ isotherm with glow
          drawPolyline(ctx, fit, ISO_JAN_0, 'rgba(220,38,38,0.28)', 9);
          drawPolyline(ctx, fit, ISO_JAN_0, '#dc2626', 3.2);

          drawLabelChip(ctx, fit, 111, 34.4, '1月 0℃等温线（秦岭—淮河）', '#dc2626', '#fff');
          drawLabelChip(ctx, fit, 122.5, 52.8, '漠河 约-30℃', '#1e3a8a', '#fff');
          drawLabelChip(ctx, fit, 110.3, 20.0, '海口 约+17℃', '#c2410c', '#fff');
        } else {
          drawLabelChip(ctx, fit, 89.2, 42.9, '吐鲁番 约33℃(最热)', '#b91c1c', '#fff');
          drawLabelChip(ctx, fit, 90, 32.5, '青藏高原 约8℃(海拔高)', '#1d4ed8', '#fff');
          drawLabelChip(ctx, fit, 116.4, 39.9, '北京 约26℃', '#c2410c', '#fff');
          drawLabelChip(ctx, fit, 113.3, 23.1, '广州 约28℃', '#c2410c', '#fff');
        }
      }

      // ---- Draw Zones ----
      function drawZones(w, h) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);
        var fit = getChinaFit(w, h);

        var zColors = {};
        ZONE_INFO.forEach(function (z) { zColors[z.id] = z.color; });
        var hl = {};
        Object.keys(ZONE_PROVS).forEach(function (k) { hl[k] = zColors[ZONE_PROVS[k]]; });

        G.geo.drawFlat(ctx, 'china', fit, { highlight: hl, border: 'rgba(60,60,60,0.32)', borderWidth: 0.6 });

        // Cold temperate cap at northern tip of Heilongjiang
        var pCold = fit.project(123.2, 52.3);
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(pCold[0], pCold[1], 18, 9, -0.2, 0, Math.PI * 2);
        ctx.fillStyle = '#60a5fa';
        ctx.fill();
        ctx.restore();

        // Qinling-Huaihe line
        drawPolyline(ctx, fit, ISO_JAN_0, '#dc2626', 2.5, [6, 4]);

        ZONE_INFO.forEach(function (z) {
          var isSel = state.selZone && state.selZone.id === z.id;
          drawLabelChip(ctx, fit, z.lon, z.lat, z.name, isSel ? '#b91c1c' : 'rgba(255,255,255,0.92)', isSel ? '#fff' : '#1e293b');
        });
      }

      // ---- Draw Rain & Dryness ----
      function drawRain(w, h) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);
        var fit = getChinaFit(w, h);

        G.geo.drawFlat(ctx, 'china', fit, {
          highlight: state.rainLayer === 'lines' ? {} : DRY_PROVS,
          land: '#f3f4f6',
          border: 'rgba(60,60,60,0.3)',
          borderWidth: 0.6
        });

        if (state.rainLayer !== 'dry') {
          drawPolyline(ctx, fit, RAIN_800, '#1d4ed8', 3);
          drawPolyline(ctx, fit, RAIN_400, '#0284c7', 3, [8, 4]);
          drawPolyline(ctx, fit, RAIN_200, '#d97706', 2.8, [4, 4]);
          drawLabelChip(ctx, fit, 114, 33.4, '800mm', '#1d4ed8', '#fff');
          drawLabelChip(ctx, fit, 114.5, 40.5, '400mm', '#0284c7', '#fff');
          drawLabelChip(ctx, fit, 99, 38.2, '200mm', '#b45309', '#fff');
        }

        if (state.rainLayer !== 'lines') {
          DRY_ZONES.forEach(function (d) {
            var isSel = state.selDry && state.selDry.id === d.id;
            drawLabelChip(ctx, fit, d.lon, d.lat, d.name, isSel ? '#dc2626' : 'rgba(255,255,255,0.9)', isSel ? '#fff' : '#0f172a');
          });
        }

        // Southeast -> Northwest decreasing arrow
        var a1 = fit.project(121, 23), a2 = fit.project(88, 42);
        ctx.save();
        ctx.strokeStyle = 'rgba(220,38,38,0.55)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#b91c1c';
        ctx.font = 'bold 12px ' + FONT;
        ctx.textAlign = 'left';
        ctx.fillText('↘ 降水由东南向西北递减', 14, 24);
        ctx.restore();
      }

      // ---- Draw Monsoon ----
      function drawMonsoon(w, h) {
        ctx.fillStyle = '#d4ecfc';
        ctx.fillRect(0, 0, w, h);
        var fit = getChinaFit(w, h);

        G.geo.drawFlat(ctx, 'china', fit, {
          land: '#e8f3d6',
          border: 'rgba(80,100,80,0.3)',
          borderWidth: 0.6
        });

        // Monsoon boundary line
        drawPolyline(ctx, fit, MONSOON_LINE, '#b45309', 3.2, [8, 5]);
        drawLabelChip(ctx, fit, 114, 30, '季风区', 'rgba(22,163,74,0.88)', '#fff');
        drawLabelChip(ctx, fit, 87, 39, '非季风区', 'rgba(180,83,9,0.85)', '#fff');

        if (state.monsoonMode === 'summer') {
          // Southeast monsoon from Pacific
          drawArrowFlow(ctx, fit, [[132, 24], [123, 29], [116, 36]], '#e11d48', state.t, 0, '东南季风(太平洋)');
          drawArrowFlow(ctx, fit, [[126, 18], [118, 25], [111, 31]], '#e11d48', state.t, 12);
          // Southwest monsoon from Indian Ocean
          drawArrowFlow(ctx, fit, [[89, 17], [98, 22], [105, 27]], '#f97316', state.t, 6, '西南季风(印度洋)');
        } else {
          // Winter monsoon from Mongolia-Siberia
          drawArrowFlow(ctx, fit, [[96, 53], [106, 44], [115, 34]], '#1d4ed8', state.t, 0, '西北季风(蒙古-西伯利亚)');
          drawArrowFlow(ctx, fit, [[110, 52], [118, 42], [120, 30]], '#2563eb', state.t, 10);
          drawArrowFlow(ctx, fit, [[122, 48], [118, 36], [113, 24]], '#3b82f6', state.t, 18, '东北季风');
        }

        // Boundary legend
        drawRoundedRect(ctx, 12, h - 38, Math.min(w - 24, 340), 28, 7);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fill();
        ctx.fillStyle = '#92400e';
        ctx.font = 'bold 12px ' + FONT;
        ctx.textAlign = 'left';
        ctx.fillText('--- 季风区界线：大兴安岭-阴山-贺兰山-巴颜喀拉山-冈底斯山', 18, h - 20);
      }

      // ---- Draw Rain Belt ----
      function drawBelt(w, h) {
        ctx.fillStyle = '#d4ecfc';
        ctx.fillRect(0, 0, w, h);
        var fit = getChinaFit(w, h);

        G.geo.drawFlat(ctx, 'china', fit, {
          land: '#e9f2dc',
          border: 'rgba(80,100,80,0.3)',
          borderWidth: 0.6
        });

        // Interpolate rain belt latitude from state.monthVal (4..10)
        var m = state.monthVal;
        var lat = 23.5;
        if (m <= 5) lat = G.util.lerp(23.5, 25.2, m - 4);
        else if (m <= 6) lat = G.util.lerp(25.2, 30.8, m - 5);
        else if (m <= 7) lat = G.util.lerp(30.8, 38.5, m - 6);
        else if (m <= 8) lat = G.util.lerp(38.5, 42.0, m - 7);
        else if (m <= 9) lat = G.util.lerp(42.0, 30.5, m - 8);
        else lat = G.util.lerp(30.5, 21.5, m - 9);

        var lonCenter = lat > 36 ? 118 : 114;
        var pC = fit.project(lonCenter, lat);
        var pW = fit.project(lonCenter + 8.5, lat);
        var pH = fit.project(lonCenter, lat + 2.6);
        var rx = Math.max(40, Math.abs(pW[0] - pC[0]));
        var ry = Math.max(16, Math.abs(pH[1] - pC[1]));

        // Animated rain belt ellipse
        ctx.save();
        var grad = ctx.createRadialGradient(pC[0], pC[1], 4, pC[0], pC[1], rx);
        grad.addColorStop(0, 'rgba(37, 99, 235, 0.72)');
        grad.addColorStop(0.7, 'rgba(56, 189, 248, 0.48)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(pC[0], pC[1], rx, ry, -0.15, 0, Math.PI * 2);
        ctx.fill();

        // Falling raindrops inside belt
        ctx.strokeStyle = '#1d4ed8';
        ctx.lineWidth = 2;
        for (var i = -4; i <= 4; i++) {
          var dx = pC[0] + i * (rx * 0.18);
          var dy = pC[1] - 6 + ((state.t * 45 + i * 13 + 100) % 18);
          ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx - 3, dy + 7); ctx.stroke();
        }
        ctx.restore();

        // Push/retreat arrow from south or north
        if (m < 8.1) {
          drawArrowFlow(ctx, fit, [[117, Math.max(18, lat - 7)], [116, lat - 1.5]], '#e11d48', state.t, 0, '暖湿气流北推');
        } else {
          drawArrowFlow(ctx, fit, [[116, Math.min(46, lat + 7)], [115, lat + 1.5]], '#1d4ed8', state.t, 0, '冷空气南压');
        }

        // Region reference markers
        drawLabelChip(ctx, fit, 113.5, 23.2, '华南', 'rgba(255,255,255,0.85)', '#334155');
        drawLabelChip(ctx, fit, 117.5, 31.2, '江淮(梅雨)', 'rgba(255,255,255,0.85)', '#334155');
        drawLabelChip(ctx, fit, 116.5, 39.2, '华北', 'rgba(255,255,255,0.85)', '#334155');
        drawLabelChip(ctx, fit, 124.5, 44.5, '东北', 'rgba(255,255,255,0.85)', '#334155');

        // Month big badge top-left
        drawRoundedRect(ctx, 14, 14, 110, 42, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fill();
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#0369a1';
        ctx.font = 'bold 20px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText(Math.round(m) + ' 月', 69, 42);
      }

      function drawLabelChip(ctx, fit, lon, lat, text, bg, fg) {
        var p = fit.project(lon, lat);
        ctx.save();
        ctx.font = 'bold 12px ' + FONT;
        var tw = ctx.measureText(text).width + 12;
        drawRoundedRect(ctx, p[0] - tw / 2, p[1] - 11, tw, 22, 6);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.12)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = fg;
        ctx.textAlign = 'center';
        ctx.fillText(text, p[0], p[1] + 4);
        ctx.restore();
      }

      function onPointerDown(e) {
        if (!state.mapFit) return;
        var rect = cv.canvas.getBoundingClientRect();
        var px = e.clientX - rect.left, py = e.clientY - rect.top;

        if (curStep === 'zones') {
          var best = null, bd = 60;
          ZONE_INFO.forEach(function (z) {
            var p = state.mapFit.project(z.lon, z.lat);
            var d = Math.hypot(px - p[0], py - p[1]);
            if (d < bd) { bd = d; best = z; }
          });
          if (best) { state.selZone = best; renderControls(); }
        } else if (curStep === 'rain') {
          var bestD = null, bd2 = 70;
          DRY_ZONES.forEach(function (d) {
            var p = state.mapFit.project(d.lon, d.lat);
            var dist = Math.hypot(px - p[0], py - p[1]);
            if (dist < bd2) { bd2 = dist; bestD = d; }
          });
          if (bestD) { state.selDry = bestD; renderControls(); }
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
          if (curStep === 'belt') {
            state.monthVal += dt * 0.75;
            if (state.monthVal > 10) state.monthVal = 4;
            if (state._beltSlider) state._beltSlider.value = String(Math.round(state.monthVal * 10));
            updateBeltCaption();
          }
        }

        ctx.clearRect(0, 0, cv.w, cv.h);
        if (curStep === 'temp') drawTemp(cv.w, cv.h);
        else if (curStep === 'zones') drawZones(cv.w, cv.h);
        else if (curStep === 'rain') drawRain(cv.w, cv.h);
        else if (curStep === 'monsoon') drawMonsoon(cv.w, cv.h);
        else drawBelt(cv.w, cv.h);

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
