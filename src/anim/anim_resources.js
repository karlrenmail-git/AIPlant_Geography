(function () {
  var G = window.GEO;
  if (!G || !G.anims) return;

  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';

  var STEPS = [
    { id: 'water', label: '水资源与南水北调' },
    { id: 'land', label: '土地资源分布' }
  ];

  // 南水北调三线精准坐标
  var ROUTE_EAST = [
    [119.4, 32.4], [119.0, 33.6], [117.2, 34.8], [116.5, 35.6], [116.1, 36.6], [116.4, 37.5], [117.2, 39.1]
  ]; // 扬州江都 -> 京杭运河 -> 山东 -> 天津
  var ROUTE_EAST_SD = [[116.1, 36.6], [118.2, 36.8], [120.4, 36.1], [121.4, 37.5]]; // 山东半岛支线
  var ROUTE_MID = [
    [111.5, 32.6], [112.5, 33.8], [113.6, 34.8], [114.5, 36.6], [114.5, 38.0], [116.3, 39.9]
  ]; // 丹江口 -> 郑州 -> 石家庄 -> 北京
  var ROUTE_MID_TJ = [[115.5, 38.9], [117.2, 39.1]]; // 天津支线
  var ROUTE_WEST = [
    [96.8, 33.0], [98.2, 34.5], [100.5, 34.8]
  ]; // 长江上游通天河/雅砻江 -> 黄河上游

  var WATER_ROUTES = [
    { id: 'all', label: '全部三线', color: '#0284c7', desc: '我国水资源“南多北少、东多西少”，南水北调把长江水调往华北和西北，缓解北方缺水！' },
    { id: 'east', label: '东线（京杭运河）', color: '#2563eb', desc: '东线：从江苏扬州江都抽引长江水，利用京杭运河输送至山东、天津，工程量小但需逐级抽水。' },
    { id: 'mid', label: '中线（丹江口→京津）', color: '#e11d48', desc: '中线：从汉江丹江口水库引水，沿途开挖渠道，地势南高北低可全程自流到北京、天津，水质优良！' },
    { id: 'west', label: '西线（长江上游→黄河）', color: '#7c3aed', desc: '西线（规划）：把长江上游的水引入黄河上游，补充西北地区水资源，工程难度最大。' }
  ];

  // 南多北少省区着色
  var WATER_PROVS = {
    '浙江': '#60a5fa', '福建': '#60a5fa', '江西': '#60a5fa', '湖南': '#60a5fa', '广东': '#60a5fa', '广西': '#60a5fa', '海南': '#60a5fa', '台湾': '#60a5fa', '云南': '#60a5fa', '贵州': '#60a5fa', '四川': '#60a5fa', '重庆': '#60a5fa', '湖北': '#60a5fa', '安徽': '#93c5fd', '江苏': '#93c5fd', '上海': '#93c5fd', '香港': '#60a5fa', '澳门': '#60a5fa',
    '黑龙江': '#bae6fd', '吉林': '#bae6fd', '辽宁': '#fde68a', '山东': '#fde68a', '河南': '#fde68a', '河北': '#fcd34d', '北京': '#fcd34d', '天津': '#fcd34d', '山西': '#fcd34d', '陕西': '#fde68a',
    '内蒙古': '#fed7aa', '宁夏': '#fdba74', '甘肃': '#fdba74', '新疆': '#fdba74', '青海': '#fde68a', '西藏': '#bae6fd'
  };

  var LAND_CATS = [
    { id: 'all', label: '全部类型', color: '#475569', pct: 100, desc: '我国土地类型齐全，但耕地占比少（约13%），草地和难以利用土地占比大，必须十分珍惜每一寸耕地！' },
    { id: 'crop', label: '耕地（东部季风区）', color: '#eab308', pct: 13, desc: '耕地主要分布在东部季风区的平原、盆地及低缓丘陵（秦岭-淮河以南为水田，以北为旱地）。' },
    { id: 'forest', label: '林地（东北/西南/东南）', color: '#16a34a', pct: 32, desc: '林地主要分布在湿润、半湿润的山区：东北林区、西南林区（天然林）和东南林区（人工林）。' },
    { id: 'grass', label: '草地（西部内陆）', color: '#84cc16', pct: 34, desc: '草地主要分布在年降水量不足400mm的北部和西部内陆高原山地（内蒙古、青藏、新疆等）。' },
    { id: 'unuse', label: '难以利用土地', color: '#d97706', pct: 16, desc: '主要分布在新疆、内蒙古的干旱沙漠戈壁，以及青藏高原的高寒荒漠。' }
  ];

  // 土地利用区域椭圆叠加（直观清晰）
  var LAND_ZONES = [
    { cat: 'crop', name: '东北旱地', lon: 124.8, lat: 45.2, rx: 3.6, ry: 3.4 },
    { cat: 'crop', name: '华北旱地', lon: 115.8, lat: 36.8, rx: 3.4, ry: 2.9 },
    { cat: 'crop', name: '南方水田', lon: 115.2, lat: 30.2, rx: 5.5, ry: 2.6 },
    { cat: 'crop', name: '四川盆地', lon: 105.5, lat: 30.5, rx: 2.6, ry: 1.9 },

    { cat: 'forest', name: '东北林区', lon: 122.5, lat: 50.2, rx: 3.5, ry: 2.5 },
    { cat: 'forest', name: '东北林区', lon: 128.5, lat: 44.5, rx: 2.6, ry: 3.0 },
    { cat: 'forest', name: '西南林区', lon: 100.5, lat: 27.5, rx: 3.4, ry: 3.0 },
    { cat: 'forest', name: '东南林区', lon: 115.2, lat: 25.5, rx: 4.5, ry: 2.3 },

    { cat: 'grass', name: '内蒙古草原', lon: 113.0, lat: 43.0, rx: 6.5, ry: 2.4 },
    { cat: 'grass', name: '青藏高寒草地', lon: 93.5, lat: 33.2, rx: 7.5, ry: 3.4 },
    { cat: 'grass', name: '天山牧场', lon: 85.5, lat: 44.0, rx: 5.0, ry: 1.8 },

    { cat: 'unuse', name: '塔克拉玛干沙漠', lon: 83.2, lat: 39.2, rx: 6.2, ry: 2.3 },
    { cat: 'unuse', name: '西北戈壁荒漠', lon: 98.5, lat: 41.2, rx: 5.2, ry: 1.9 },
    { cat: 'unuse', name: '藏北高寒荒漠', lon: 83.5, lat: 33.8, rx: 4.5, ry: 2.1 }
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

  function drawAnimatedRoute(ctx, fit, pts, color, lw, t, active) {
    ctx.save();
    ctx.globalAlpha = active ? 1 : 0.22;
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
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = lw * 0.45;
      ctx.setLineDash([7, 11]);
      ctx.lineDashOffset = -t * 40;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  G.anims.register('resources', {
    title: '中国的自然资源',
    create: function (el, opts) {
      opts = opts || {};
      var curStep = opts.step && STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'water';

      el.innerHTML = '';
      var root = G.util.el('div', 'an-rs-root');
      root.style.cssText = 'font-family:' + FONT + ';user-select:none;color:#1e2a3a;';

      var tabBar = G.util.el('div', 'an-rs-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);

      var stage = G.util.el('div', 'an-rs-stage');
      stage.style.cssText = 'position:relative;border-radius:14px;overflow:hidden;background:#dff0fd;border:1px solid #cde0f5;';
      root.appendChild(stage);

      var ctrlBar = G.util.el('div', 'an-rs-ctrl');
      ctrlBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px;padding:6px 10px;background:#f5f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrlBar);

      var caption = G.util.el('div', 'an-rs-cap');
      caption.style.cssText = 'margin-top:6px;padding:7px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.45;color:#3d2c00;';
      root.appendChild(caption);

      el.appendChild(root);

      var cv = G.util.canvas(stage, 0.64, 510);
      var ctx = cv.ctx;

      var state = {
        t: 0,
        playing: true,
        waterRoute: 'all',
        landCat: 'all'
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
        if (curStep === 'water') {
          WATER_ROUTES.forEach(function (r) {
            var b = G.util.el('button', '', r.label);
            b.style.cssText = pillStyle(state.waterRoute === r.id, r.color);
            b.onclick = function () { state.waterRoute = r.id; renderControls(); };
            ctrlBar.appendChild(b);
          });
          var pBtn = G.util.el('button', '', state.playing ? '⏸ 暂停' : '▶ 播放');
          pBtn.style.cssText = pillStyle(false);
          pBtn.onclick = function () { state.playing = !state.playing; renderControls(); };
          ctrlBar.appendChild(pBtn);

          var cur = WATER_ROUTES.filter(function (x) { return x.id === state.waterRoute; })[0];
          setCaption(cur.desc);
        } else {
          LAND_CATS.forEach(function (c) {
            var b = G.util.el('button', '', c.label);
            b.style.cssText = pillStyle(state.landCat === c.id, c.color);
            b.onclick = function () { state.landCat = c.id; renderControls(); };
            ctrlBar.appendChild(b);
          });
          var curL = LAND_CATS.filter(function (x) { return x.id === state.landCat; })[0];
          setCaption(curL.desc);
        }
      }

      function drawWater(w, h) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);

        var fit = G.geo.fitFlat('china', { x: 10, y: 10, w: w - 20, h: h - 20 }, [72, 2, 137, 55]);
        G.geo.drawFlat(ctx, 'china', fit, { highlight: WATER_PROVS, border: 'rgba(60,60,60,0.28)', borderWidth: 0.6 });

        var r = state.waterRoute;
        drawAnimatedRoute(ctx, fit, ROUTE_WEST, '#7c3aed', 5, state.t, r === 'all' || r === 'west');
        drawAnimatedRoute(ctx, fit, ROUTE_MID, '#e11d48', 5.5, state.t, r === 'all' || r === 'mid');
        drawAnimatedRoute(ctx, fit, ROUTE_MID_TJ, '#e11d48', 4.5, state.t, r === 'all' || r === 'mid');
        drawAnimatedRoute(ctx, fit, ROUTE_EAST, '#1d4ed8', 5.5, state.t, r === 'all' || r === 'east');
        drawAnimatedRoute(ctx, fit, ROUTE_EAST_SD, '#1d4ed8', 4.2, state.t, r === 'all' || r === 'east');

        // Key nodes
        var pts = [
          { name: '扬州', lon: 119.4, lat: 32.4, dx: 20, dy: 8, col: '#1d4ed8' },
          { name: '丹江口', lon: 111.5, lat: 32.6, dx: -24, dy: 8, col: '#e11d48' },
          { name: '北京', lon: 116.3, lat: 39.9, dx: -6, dy: -12, col: '#e11d48' },
          { name: '天津', lon: 117.2, lat: 39.1, dx: 22, dy: 4, col: '#1d4ed8' },
          { name: '西线', lon: 98.5, lat: 34.4, dx: -20, dy: -10, col: '#7c3aed' }
        ];
        pts.forEach(function (pt) {
          var p = fit.project(pt.lon, pt.lat);
          ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, Math.PI * 2);
          ctx.fillStyle = pt.col; ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
          ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'center';
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.92)';
          ctx.strokeText(pt.name, p[0] + pt.dx, p[1] + pt.dy);
          ctx.fillStyle = pt.col;
          ctx.fillText(pt.name, p[0] + pt.dx, p[1] + pt.dy);
        });

        // Legend box top-left
        drawRoundedRect(ctx, 12, 12, w < 460 ? 150 : 178, 76, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1; ctx.stroke();
        ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'left';
        ctx.fillStyle = '#0369a1'; ctx.fillText('水资源：南多北少', 20, 32);
        ctx.fillStyle = '#2563eb'; ctx.fillText('■ 蓝色：丰水/多水带', 20, 52);
        ctx.fillStyle = '#d97706'; ctx.fillText('■ 橙黄：少水/缺水带', 20, 72);
      }

      function drawLand(w, h) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);

        var fit = G.geo.fitFlat('china', { x: 10, y: 10, w: w - 20, h: h - 20 }, [72, 2, 137, 55]);
        G.geo.drawFlat(ctx, 'china', fit, { land: '#f4f1ea', border: 'rgba(90,90,90,0.28)', borderWidth: 0.6 });

        var catCol = { crop: '#eab308', forest: '#16a34a', grass: '#84cc16', unuse: '#d97706' };

        LAND_ZONES.forEach(function (z) {
          var show = state.landCat === 'all' || state.landCat === z.cat;
          var p = fit.project(z.lon, z.lat);
          var rx = Math.max(12, Math.abs(fit.project(z.lon + z.rx, z.lat)[0] - p[0]));
          var ry = Math.max(9, Math.abs(fit.project(z.lon, z.lat + z.ry)[1] - p[1]));

          ctx.save();
          ctx.globalAlpha = show ? 0.68 : 0.10;
          ctx.beginPath();
          ctx.ellipse(p[0], p[1], rx, ry, 0, 0, Math.PI * 2);
          ctx.fillStyle = catCol[z.cat];
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          if (show) {
            ctx.globalAlpha = 1;
            ctx.font = 'bold 11px ' + FONT;
            ctx.textAlign = 'center';
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(255,255,255,0.92)';
            ctx.strokeText(z.name, p[0], p[1] + 4);
            ctx.fillStyle = '#1e293b';
            ctx.fillText(z.name, p[0], p[1] + 4);
          }
          ctx.restore();
        });

        // Mini proportion bar card top-left (if width >= 440)
        var bw = w < 460 ? 132 : 168;
        drawRoundedRect(ctx, 12, 12, bw, 96, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#1e293b'; ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText('我国土地利用构成', 20, 30);

        var bars = [
          { label: '草地 34%', pct: 34, col: '#84cc16' },
          { label: '林地 32%', pct: 32, col: '#16a34a' },
          { label: '难利用 16%', pct: 16, col: '#d97706' },
          { label: '耕地 13%', pct: 13, col: '#eab308' }
        ];
        bars.forEach(function (b, idx) {
          var y = 44 + idx * 15;
          ctx.fillStyle = '#475569'; ctx.font = '11px ' + FONT;
          ctx.fillText(b.label, 20, y + 6);
          var barX = 88, maxW = bw - 88;
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(barX, y - 2, maxW, 8);
          ctx.fillStyle = b.col;
          ctx.fillRect(barX, y - 2, maxW * (b.pct / 40), 8);
        });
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
        if (curStep === 'water') drawWater(cv.w, cv.h);
        else drawLand(cv.w, cv.h);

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
