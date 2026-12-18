(function () {
  var G = window.GEO;
  if (!G || !G.anims) return;

  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';

  var STEPS = [
    { id: 'steps', label: '三级阶梯剖面' },
    { id: 'mountains', label: '主要山脉走向' },
    { id: 'landforms', label: '四大地形区' },
    { id: 'effects', label: '地势的影响' }
  ];

  // 两条阶梯界线
  var LINE1 = [[76, 37], [83, 36.5], [90, 36.2], [94, 39], [99, 38], [102.5, 36.8], [100, 33], [99.5, 29], [100.5, 25]];
  var LINE2 = [[122.5, 52], [120.5, 47.5], [117.5, 42], [114.6, 40.3], [113.4, 35.4], [110.2, 31.6], [109.4, 29.8], [110.5, 28.4], [109.4, 25.8]];

  var MOUNTAINS = [
    { id: 'tianshan', name: '天山', dir: '东西走向', group: 'ew', pts: [[80, 42.3], [86, 43.2], [93, 42.8]], desc: '准噶尔盆地与塔里木盆地的分界线' },
    { id: 'yinshan', name: '阴山', dir: '东西走向', group: 'ew', pts: [[107, 41.2], [111, 41.2], [115, 41.5]], desc: '季风区与非季风区界线组成部分' },
    { id: 'kunlun', name: '昆仑山', dir: '东西走向', group: 'ew', pts: [[76, 37], [84, 36.5], [93, 36]], desc: '第一、二级阶梯界线；塔里木盆地与青藏高原分界' },
    { id: 'qinling', name: '秦岭', dir: '东西走向', group: 'ew', pts: [[104.5, 34], [108.5, 33.8], [112.2, 33.5]], desc: '我国南北方重要分界线，阻挡冬季风南下' },
    { id: 'nanling', name: '南岭', dir: '东西走向', group: 'ew', pts: [[111, 25.5], [113.8, 25.2], [116.2, 25.3]], desc: '长江水系与珠江水系的分水岭' },

    { id: 'dxal', name: '大兴安岭', dir: '东北—西南走向', group: 'nesw', pts: [[122.5, 52], [120.5, 47.5], [117.5, 42]], desc: '二、三级阶梯界线；东北平原与内蒙古高原分界' },
    { id: 'taihang', name: '太行山', dir: '东北—西南走向', group: 'nesw', pts: [[114.6, 40.3], [114, 38], [113.4, 35.4]], desc: '二、三级阶梯界线；华北平原与黄土高原分界' },
    { id: 'wushan', name: '巫山', dir: '东北—西南走向', group: 'nesw', pts: [[110.3, 31.6], [109.4, 29.8]], desc: '二、三级阶梯界线；长江中下游平原与四川盆地分界' },
    { id: 'xuefeng', name: '雪峰山', dir: '东北—西南走向', group: 'nesw', pts: [[110.6, 28.5], [109.4, 25.8]], desc: '二、三级阶梯界线；东南丘陵与云贵高原分界' },
    { id: 'changbai', name: '长白山', dir: '东北—西南走向', group: 'nesw', pts: [[129, 44], [127, 42], [125, 40.5]], desc: '东北地区东部主要山脉，有著名的天池' },
    { id: 'wuyi', name: '武夷山', dir: '东北—西南走向', group: 'nesw', pts: [[118.2, 28], [117, 26.5], [116, 25]], desc: '福建与江西两省分界山脉' },
    { id: 'taiwan', name: '台湾山脉', dir: '东北—西南走向', group: 'nesw', pts: [[121.6, 24.8], [121.1, 23.5], [120.7, 22.3]], desc: '主峰玉山是我国东部最高峰' },

    { id: 'altai', name: '阿尔泰山', dir: '西北—东南走向', group: 'nwse', pts: [[85.8, 49], [88.5, 47.8], [91, 46.5]], desc: '位于新疆最北部，意为“金山”' },
    { id: 'qilian', name: '祁连山', dir: '西北—东南走向', group: 'nwse', pts: [[94.5, 39.5], [98.5, 38.2], [102.5, 37]], desc: '一、二级阶梯界线；青藏高原与河西走廊分界' },
    { id: 'xxal', name: '小兴安岭', dir: '西北—东南走向', group: 'nwse', pts: [[126.5, 50], [128.5, 48.5], [130.3, 46.8]], desc: '东北林区重要组成部分' },

    { id: 'helan', name: '贺兰山', dir: '南北走向', group: 'ns', pts: [[106.2, 39.5], [105.7, 37.8]], desc: '宁夏平原的天然屏障，季风区界线之一' },
    { id: 'hengduan', name: '横断山脉', dir: '南北走向', group: 'ns', pts: [[99.2, 33], [99.8, 29], [100.5, 25.5]], desc: '一、二级阶梯界线，山高谷深、山河相间' },

    { id: 'himalaya', name: '喜马拉雅山', dir: '弧形山脉', group: 'arc', pts: [[79.5, 31.5], [84, 28.8], [89, 28], [94.5, 29.3]], desc: '世界最高大山脉，主峰珠穆朗玛峰海拔8848.86米' }
  ];

  var DIR_GROUPS = [
    { id: 'all', label: '全部', color: '#e65100' },
    { id: 'ew', label: '东西走向', color: '#e53935' },
    { id: 'nesw', label: '东北-西南', color: '#1e88e5' },
    { id: 'nwse', label: '西北-东南', color: '#8e24aa' },
    { id: 'ns', label: '南北走向', color: '#00897b' },
    { id: 'arc', label: '弧形山脉', color: '#f4511e' }
  ];

  var LANDFORMS = [
    { id: 'qz', name: '青藏高原', cat: 'plateau', lon: 88.5, lat: 32.8, rx: 10.5, ry: 4.8, desc: '世界屋脊，平均海拔4000米以上，雪山连绵、冰川广布' },
    { id: 'nmg', name: '内蒙古高原', cat: 'plateau', lon: 112.5, lat: 42.8, rx: 7.5, ry: 2.5, desc: '地势平坦开阔，一望无际，草原广布' },
    { id: 'ht', name: '黄土高原', cat: 'plateau', lon: 108.5, lat: 36.6, rx: 3.6, ry: 2.1, desc: '黄土广布，千沟万壑、支离破碎' },
    { id: 'yg', name: '云贵高原', cat: 'plateau', lon: 104.2, lat: 25.6, rx: 4.0, ry: 2.3, desc: '地形崎岖，喀斯特地貌广布，多峰林溶洞' },

    { id: 'tlm', name: '塔里木盆地', cat: 'basin', lon: 83.2, lat: 39.5, rx: 6.2, ry: 2.4, desc: '我国面积最大的盆地，内有塔克拉玛干沙漠' },
    { id: 'zge', name: '准噶尔盆地', cat: 'basin', lon: 86.5, lat: 45.4, rx: 4.5, ry: 1.9, desc: '我国纬度最高的盆地，受大西洋水汽影响较湿润' },
    { id: 'cdm', name: '柴达木盆地', cat: 'basin', lon: 94.5, lat: 37.3, rx: 3.3, ry: 1.4, desc: '海拔最高的盆地，矿产丰富，有“聚宝盆”之称' },
    { id: 'sc', name: '四川盆地', cat: 'basin', lon: 105.4, lat: 30.5, rx: 2.8, ry: 1.9, desc: '紫色盆地，内有成都平原，被称为“天府之国”' },

    { id: 'db', name: '东北平原', cat: 'plain', lon: 124.5, lat: 45.2, rx: 3.8, ry: 3.4, desc: '我国面积最大的平原，黑土广布、沃野千里' },
    { id: 'hb', name: '华北平原', cat: 'plain', lon: 115.0, lat: 36.8, rx: 2.6, ry: 2.8, desc: '又称黄淮海平原，由黄河、淮河、海河冲积而成' },
    { id: 'cj', name: '长江中下游平原', cat: 'plain', lon: 116.5, lat: 30.5, rx: 4.5, ry: 1.7, desc: '地势低平、河湖密布，著名的“鱼米之乡”' },

    { id: 'ld', name: '辽东丘陵', cat: 'hill', lon: 122.8, lat: 40.2, rx: 1.8, ry: 1.2, desc: '位于辽东半岛，盛产苹果等温带水果' },
    { id: 'sd', name: '山东丘陵', cat: 'hill', lon: 120.5, lat: 36.8, rx: 1.9, ry: 1.2, desc: '位于山东半岛，泰山矗立其间' },
    { id: 'dn', name: '东南丘陵', cat: 'hill', lon: 115.8, lat: 26.5, rx: 4.5, ry: 2.4, desc: '我国面积最大的丘陵，梯田广布、盛产茶树和柑橘' }
  ];

  var LF_CATS = [
    { id: 'all', label: '全部地形区', color: '#455a64' },
    { id: 'plateau', label: '四大高原', color: '#d87a2e' },
    { id: 'basin', label: '四大盆地', color: '#e6b422' },
    { id: 'plain', label: '三大平原', color: '#43a047' },
    { id: 'hill', label: '三大丘陵', color: '#8bc34a' }
  ];

  var EFFECTS = [
    { id: 'climate', label: '🌧️ 利于水汽深入', desc: '西高东低、面向海洋的地势，有利于太平洋暖湿气流深入内陆，带来丰沛降水！' },
    { id: 'river', label: '🚢 大河滚滚东流', desc: '“一江春水向东流”，我国多数大河自西向东奔流入海，沟通了东西水上交通！' },
    { id: 'hydro', label: '⚡ 阶梯交界水能大', desc: '河流从高一级阶梯流入低一级阶梯时，落差巨大、水流湍急，蕴藏着丰富的水能资源！' }
  ];

  function pillStyle(active, color) {
    var c = color || '#2b7de9';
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

  function distToSegment(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    var l2 = dx * dx + dy * dy;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  G.anims.register('china-terrain', {
    title: '中国的地形地势',
    create: function (el, opts) {
      opts = opts || {};
      var curStep = opts.step && STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'steps';

      el.innerHTML = '';
      var root = G.util.el('div', 'an-ct-root');
      root.style.cssText = 'font-family:' + FONT + ';user-select:none;color:#1e2a3a;';

      // Top tabs
      var tabBar = G.util.el('div', 'an-ct-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;align-items:center;';
      root.appendChild(tabBar);

      // Canvas wrap
      var stage = G.util.el('div', 'an-ct-stage');
      stage.style.cssText = 'position:relative;border-radius:14px;overflow:hidden;background:#eaf4ff;border:1px solid #d5e4f5;';
      root.appendChild(stage);

      // Controls bar
      var ctrlBar = G.util.el('div', 'an-ct-ctrl');
      ctrlBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px;padding:6px 10px;background:#f5f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrlBar);

      // Caption
      var caption = G.util.el('div', 'an-ct-cap');
      caption.style.cssText = 'margin-top:6px;padding:7px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.45;color:#3d2c00;';
      root.appendChild(caption);

      el.appendChild(root);

      var cv = G.util.canvas(stage, 0.62, 500);
      var ctx = cv.ctx;

      // State
      var state = {
        t: 0,
        playing: true,
        // steps
        latLine: 32, // 32 or 36
        reveal: 1.0, // 0..1 animation progress
        activeTier: 0, // 0=all, 1, 2, 3
        // mountains
        dirGroup: 'all',
        selMtn: MOUNTAINS[3], // 秦岭
        showStepLines: true,
        // landforms
        lfCat: 'all',
        selLf: LANDFORMS[0], // 青藏高原
        // effects
        effMode: 'climate',
        // cached map fit for hit-testing
        mapFit: null
      };

      function setCaption(txt) { caption.textContent = txt; }

      function renderTabs() {
        tabBar.innerHTML = '';
        STEPS.forEach(function (s) {
          var b = G.util.el('button', '', s.label);
          b.style.cssText = pillStyle(s.id === curStep, '#1e6fd9');
          b.onclick = function () {
            curStep = s.id;
            if (curStep === 'steps') { state.reveal = 0.05; state.playing = true; }
            renderTabs();
            renderControls();
          };
          tabBar.appendChild(b);
        });
      }

      function renderControls() {
        ctrlBar.innerHTML = '';
        if (curStep === 'steps') {
          var playBtn = G.util.el('button', '', state.playing ? '⏸ 暂停动画' : '▶ 播放剖面');
          playBtn.style.cssText = pillStyle(true, '#16a34a');
          playBtn.onclick = function () {
            if (!state.playing && state.reveal >= 0.99) state.reveal = 0.02;
            state.playing = !state.playing;
            renderControls();
          };
          ctrlBar.appendChild(playBtn);

          var b32 = G.util.el('button', '', '沿北纬32°剖面');
          b32.style.cssText = pillStyle(state.latLine === 32, '#2563eb');
          b32.onclick = function () { state.latLine = 32; state.reveal = 0.05; state.playing = true; renderControls(); };
          ctrlBar.appendChild(b32);

          var b36 = G.util.el('button', '', '沿北纬36°剖面');
          b36.style.cssText = pillStyle(state.latLine === 36, '#2563eb');
          b36.onclick = function () { state.latLine = 36; state.reveal = 0.05; state.playing = true; renderControls(); };
          ctrlBar.appendChild(b36);

          var lbl = G.util.el('span', '', '进度：');
          lbl.style.marginLeft = '4px';
          ctrlBar.appendChild(lbl);
          var rng = G.util.el('input');
          rng.type = 'range'; rng.min = '10'; rng.max = '100'; rng.value = String(Math.round(state.reveal * 100));
          rng.style.cssText = 'width:110px;vertical-align:middle;cursor:pointer;';
          rng.oninput = function () { state.playing = false; state.reveal = Number(rng.value) / 100; playBtn.textContent = '▶ 播放剖面'; };
          ctrlBar.appendChild(rng);
          state._stepsSlider = rng;

          setCaption('我国地势西高东低，呈三级阶梯状分布！点击画面中各阶梯或切换北纬32°/36°剖面线仔细观察。');
        } else if (curStep === 'mountains') {
          DIR_GROUPS.forEach(function (g) {
            var b = G.util.el('button', '', g.label);
            b.style.cssText = pillStyle(state.dirGroup === g.id, g.color);
            b.onclick = function () { state.dirGroup = g.id; renderControls(); };
            ctrlBar.appendChild(b);
          });
          var tog = G.util.el('button', '', state.showStepLines ? '✓ 阶梯界线' : '○ 阶梯界线');
          tog.style.cssText = pillStyle(state.showStepLines, '#d97706');
          tog.onclick = function () { state.showStepLines = !state.showStepLines; renderControls(); };
          ctrlBar.appendChild(tog);

          if (state.selMtn) {
            setCaption('【' + state.selMtn.name + '】（' + state.selMtn.dir + '）：' + state.selMtn.desc + '。（点击地图上任意山脉查看）');
          } else {
            setCaption('纵横交错的山脉构成我国地形的“骨架”。点击地图上的山脉，查看它的名称与走向！');
          }
        } else if (curStep === 'landforms') {
          LF_CATS.forEach(function (c) {
            var b = G.util.el('button', '', c.label);
            b.style.cssText = pillStyle(state.lfCat === c.id, c.color);
            b.onclick = function () { state.lfCat = c.id; renderControls(); };
            ctrlBar.appendChild(b);
          });
          if (state.selLf) {
            setCaption('【' + state.selLf.name + '】：' + state.selLf.desc + '。（点击地图上其他地形区切换）');
          } else {
            setCaption('四大高原、四大盆地、三大平原、三大丘陵镶嵌在山脉网格中。点击地形区了解特点！');
          }
        } else if (curStep === 'effects') {
          EFFECTS.forEach(function (ef) {
            var b = G.util.el('button', '', ef.label);
            b.style.cssText = pillStyle(state.effMode === ef.id, '#0284c7');
            b.onclick = function () { state.effMode = ef.id; renderControls(); };
            ctrlBar.appendChild(b);
          });
          var pBtn = G.util.el('button', '', state.playing ? '⏸ 暂停' : '▶ 播放');
          pBtn.style.cssText = pillStyle(false);
          pBtn.onclick = function () { state.playing = !state.playing; renderControls(); };
          ctrlBar.appendChild(pBtn);

          var curEf = EFFECTS.filter(function (e) { return e.id === state.effMode; })[0];
          setCaption(curEf ? curEf.desc : '');
        }
      }

      // ---- Draw Step 1: 3-tier profile ----
      function drawSteps(w, h) {
        // Sky gradient
        var sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#c8e7ff');
        sky.addColorStop(0.75, '#f0f8ff');
        sky.addColorStop(1, '#dceeff');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        var padL = w < 460 ? 44 : 58;
        var padR = 20;
        var padT = 36;
        var padB = 46;
        var gw = w - padL - padR;
        var gh = h - padT - padB;
        var baseY = padT + gh;

        // Title
        ctx.fillStyle = '#1e3a5f';
        ctx.font = 'bold ' + (w < 460 ? 14 : 16) + 'px ' + FONT;
        ctx.textAlign = 'left';
        ctx.fillText('中国地势三级阶梯示意图（沿 ' + state.latLine + '°N）', padL, 24);

        // Mini China map inset top-right (if width allows)
        if (w >= 480) {
          var mw = 138, mh = 96, mx = w - mw - 14, my = 12;
          drawRoundedRect(ctx, mx, my, mw, mh, 10);
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.fill();
          ctx.strokeStyle = '#b9d4f0';
          ctx.lineWidth = 1;
          ctx.stroke();

          var miniFit = G.geo.fitFlat('china', { x: mx + 6, y: my + 4, w: mw - 12, h: mh - 8 }, [72, 2, 137, 55]);
          G.geo.drawFlat(ctx, 'china', miniFit, { land: '#cfe8b8', border: 'rgba(80,100,80,.25)', borderWidth: 0.4 });
          // Draw section line
          var pA = miniFit.project(78, state.latLine), pB = miniFit.project(124, state.latLine);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.moveTo(pA[0], pA[1]); ctx.lineTo(pB[0], pB[1]); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#dc2626';
          ctx.font = 'bold 11px ' + FONT;
          ctx.textAlign = 'right';
          ctx.fillText(state.latLine + '°N', pB[0] - 2, pB[1] - 4);
        }

        // Y-axis elevation grid (0 to 5000m)
        var elevs = [0, 1000, 2000, 3000, 4000, 5000];
        ctx.font = '12px ' + FONT;
        ctx.textAlign = 'right';
        elevs.forEach(function (ev) {
          var y = baseY - (ev / 5500) * gh;
          ctx.strokeStyle = ev === 0 ? '#3b82f6' : 'rgba(100,130,170,0.22)';
          ctx.lineWidth = ev === 0 ? 1.5 : 1;
          ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + gw, y); ctx.stroke();
          ctx.fillStyle = '#475569';
          ctx.fillText(ev + 'm', padL - 6, y + 4);
        });

        // Elevation profile curve function f(u) for u in [0..1] (West -> East)
        function profileElev(u) {
          if (state.latLine === 32) {
            if (u < 0.04) return 3800 + u * 20000;
            if (u < 0.34) return 4400 + Math.sin(u * 38) * 260 + Math.cos(u * 70) * 140; // 青藏高原
            if (u < 0.42) { // 横断山脉陡降
              var k = (u - 0.34) / 0.08;
              return 4500 * (1 - k) + 650 * k + Math.sin(k * Math.PI * 3) * 320;
            }
            if (u < 0.62) return 600 + Math.sin((u - 0.42) * 30) * 120; // 四川盆地
            if (u < 0.67) { // 巫山
              var k2 = (u - 0.62) / 0.05;
              return 600 + Math.sin(k2 * Math.PI) * 950 - k2 * 450;
            }
            if (u < 0.87) return 120 + Math.sin(u * 40) * 35; // 长江中下游平原
            return -80; // 东海/黄海
          } else {
            if (u < 0.04) return 3600 + u * 15000;
            if (u < 0.33) return 4200 + Math.sin(u * 35) * 240; // 青藏高原
            if (u < 0.40) { // 祁连山
              var q = (u - 0.33) / 0.07;
              return 4200 * (1 - q) + 1500 * q + Math.sin(q * Math.PI) * 550;
            }
            if (u < 0.63) return 1550 + Math.sin((u - 0.40) * 45) * 160; // 黄土高原
            if (u < 0.69) { // 太行山
              var t2 = (u - 0.63) / 0.06;
              return 1550 * (1 - t2) + 120 * t2 + Math.sin(t2 * Math.PI) * 520;
            }
            if (u < 0.87) return 100 + Math.sin(u * 36) * 28; // 华北平原
            return -80; // 黄海
          }
        }

        // Draw ocean on the right
        var seaX = padL + gw * 0.86;
        var seaY = baseY;
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(seaX, seaY, padL + gw - seaX, 24);
        ctx.fillStyle = '#0369a1';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText(state.latLine === 32 ? '东海' : '黄海', seaX + (padL + gw - seaX) / 2, seaY + 17);

        // Clip reveal width
        var maxU = Math.max(0.05, Math.min(1, state.reveal));
        ctx.save();
        ctx.beginPath();
        ctx.rect(padL, 0, gw * maxU + 2, h);
        ctx.clip();

        // Draw colored terrain segments (Tier 1, Tier 2, Tier 3)
        var tiers = [
          { id: 1, u0: 0, u1: 0.38, c1: '#c26d2d', c2: '#e29d58', name: '第一级阶梯', elev: '4000米以上', sub: state.latLine === 32 ? '青藏高原' : '青藏高原' },
          { id: 2, u0: 0.38, u1: 0.66, c1: '#d9a441', c2: '#f0cf7b', name: '第二级阶梯', elev: '1000~2000米', sub: state.latLine === 32 ? '四川盆地' : '黄土高原' },
          { id: 3, u0: 0.66, u1: 0.87, c1: '#59a949', c2: '#95d57d', name: '第三级阶梯', elev: '500米以下', sub: state.latLine === 32 ? '长江中下游平原' : '华北平原' }
        ];

        tiers.forEach(function (tr) {
          var grad = ctx.createLinearGradient(0, padT, 0, baseY);
          grad.addColorStop(0, tr.c1);
          grad.addColorStop(1, tr.c2);
          ctx.beginPath();
          var xStart = padL + tr.u0 * gw;
          ctx.moveTo(xStart, baseY + 24);
          var stepsN = 40;
          for (var i = 0; i <= stepsN; i++) {
            var u = tr.u0 + (tr.u1 - tr.u0) * (i / stepsN);
            var ev = Math.max(0, profileElev(u));
            ctx.lineTo(padL + u * gw, baseY - (ev / 5500) * gh);
          }
          ctx.lineTo(padL + tr.u1 * gw, baseY + 24);
          ctx.closePath();
          ctx.fillStyle = grad;
          ctx.fill();

          if (state.activeTier === tr.id) {
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 3;
            ctx.stroke();
          }
        });

        // Top outline
        ctx.beginPath();
        for (var j = 0; j <= 120; j++) {
          var uu = (j / 120) * 0.87;
          var e2 = Math.max(0, profileElev(uu));
          var px = padL + uu * gw, py = baseY - (e2 / 5500) * gh;
          if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = '#6b4423';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Snow caps on Tier 1
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        [0.08, 0.17, 0.27].forEach(function (su) {
          var sx = padL + su * gw, sy = baseY - (profileElev(su) / 5500) * gh;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - 10, sy + 14);
          ctx.lineTo(sx + 10, sy + 14);
          ctx.closePath();
          ctx.fill();
        });

        // Vertical dashed boundary markers + mountain labels
        var b1x = padL + 0.38 * gw;
        var b2x = padL + 0.66 * gw;
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(b1x, padT + 14); ctx.lineTo(b1x, baseY); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(b2x, padT + 46); ctx.lineTo(b2x, baseY); ctx.stroke();
        ctx.setLineDash([]);

        // Boundary tags
        var tag1 = state.latLine === 32 ? '横断山脉' : '祁连山脉';
        var tag2 = state.latLine === 32 ? '巫山' : '太行山脉';
        drawTag(ctx, b1x, padT + 26, tag1, '#dc2626', '#fff');
        drawTag(ctx, b2x, padT + 58, tag2, '#dc2626', '#fff');

        // Tier labels
        ctx.textAlign = 'center';
        tiers.forEach(function (tr) {
          var cx = padL + ((tr.u0 + tr.u1) / 2) * gw;
          var midElev = tr.id === 1 ? 4300 : (tr.id === 2 ? (state.latLine === 32 ? 750 : 1600) : 150);
          var topY = baseY - (midElev / 5500) * gh;
          var labelY = tr.id === 1 ? topY + 34 : (tr.id === 2 ? topY - 40 : topY - 42);
          ctx.fillStyle = tr.id === 1 ? '#fff' : '#1e293b';
          ctx.font = 'bold ' + (w < 460 ? 13 : 14) + 'px ' + FONT;
          ctx.fillText(tr.name, cx, labelY);
          ctx.font = '12px ' + FONT;
          ctx.fillText(tr.sub, cx, labelY + 17);
          ctx.fillStyle = tr.id === 1 ? '#fef3c7' : '#475569';
          ctx.fillText(tr.elev, cx, labelY + 33);
        });

        ctx.restore();

        // West / East arrow at bottom
        ctx.fillStyle = '#334155';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'left';
        ctx.fillText('⬅ 西（高）', padL, h - 10);
        ctx.textAlign = 'right';
        ctx.fillText('东（低）➡', padL + gw, h - 10);
        ctx.textAlign = 'center';
        if (w >= 560) {
          ctx.font = '12px ' + FONT;
          ctx.fillStyle = '#64748b';
          ctx.fillText('一二级界线：昆仑山—祁连山—横断山  |  二三级界线：大兴安岭—太行山—巫山—雪峰山', w / 2, h - 10);
        }
      }

      function drawTag(ctx, cx, cy, text, bg, fg) {
        ctx.font = 'bold 12px ' + FONT;
        var tw = ctx.measureText(text).width + 14;
        drawRoundedRect(ctx, cx - tw / 2, cy - 11, tw, 22, 6);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.fillStyle = fg;
        ctx.textAlign = 'center';
        ctx.fillText(text, cx, cy + 4);
      }

      // ---- Draw Step 2: Mountains on real China map ----
      function drawMountains(w, h) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);

        var box = { x: 10, y: 10, w: w - 20, h: h - 20 };
        var fit = G.geo.fitFlat('china', box, [72, 2, 137, 55]);
        state.mapFit = fit;

        G.geo.drawFlat(ctx, 'china', fit, {
          land: '#f3ebd8',
          border: 'rgba(120,105,85,0.28)',
          borderWidth: 0.6
        });

        // Draw step boundary lines if enabled
        if (state.showStepLines) {
          drawGeoPolyline(ctx, fit, LINE1, '#d97706', 3, [7, 5]);
          drawGeoPolyline(ctx, fit, LINE2, '#0284c7', 3, [7, 5]);
          // Labels for tier I / II / III
          var t1 = fit.project(87, 33), t2 = fit.project(105, 38), t3 = fit.project(118, 34);
          drawBadge(ctx, t1[0], t1[1], '一', '#d97706');
          drawBadge(ctx, t2[0], t2[1], '二', '#0284c7');
          drawBadge(ctx, t3[0], t3[1], '三', '#16a34a');
        }

        // Draw mountain ranges
        var groupColor = {};
        DIR_GROUPS.forEach(function (g) { groupColor[g.id] = g.color; });

        MOUNTAINS.forEach(function (m) {
          var active = state.dirGroup === 'all' || state.dirGroup === m.group;
          var isSel = state.selMtn && state.selMtn.id === m.id;
          var col = groupColor[m.group] || '#b45309';

          ctx.save();
          ctx.globalAlpha = active ? 1 : 0.18;
          ctx.beginPath();
          for (var i = 0; i < m.pts.length; i++) {
            var p = fit.project(m.pts[i][0], m.pts[i][1]);
            if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
          }
          ctx.strokeStyle = isSel ? '#ff1744' : col;
          ctx.lineWidth = isSel ? 6 : 4;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();

          // Small ridge triangles along midpoint
          var midIdx = Math.floor(m.pts.length / 2);
          var mp = fit.project(m.pts[midIdx][0], m.pts[midIdx][1]);
          if (m.pts.length === 2) {
            var p0 = fit.project(m.pts[0][0], m.pts[0][1]);
            var p1 = fit.project(m.pts[1][0], m.pts[1][1]);
            mp = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
          }
          if (isSel) {
            var pulse = 8 + Math.sin(state.t * 5) * 3;
            ctx.beginPath();
            ctx.arc(mp[0], mp[1], pulse, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255,23,68,0.6)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }

          if (active || isSel) {
            ctx.font = (isSel ? 'bold 13px ' : 'bold 11px ') + FONT;
            ctx.textAlign = 'center';
            var lx = mp[0], ly = mp[1] - 7;
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(255,255,255,0.92)';
            ctx.strokeText(m.name, lx, ly);
            ctx.fillStyle = isSel ? '#b91c1c' : '#2c1810';
            ctx.fillText(m.name, lx, ly);
          }
          ctx.restore();
        });

        // Legend box top-left
        drawRoundedRect(ctx, 12, 12, w < 460 ? 124 : 148, 56, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.font = 'bold 12px ' + FONT;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#d97706';
        ctx.fillText('--- 一、二级阶梯界线', 20, 34);
        ctx.fillStyle = '#0284c7';
        ctx.fillText('--- 二、三级阶梯界线', 20, 54);
      }

      function drawGeoPolyline(ctx, fit, pts, color, lw, dash) {
        ctx.save();
        ctx.beginPath();
        for (var i = 0; i < pts.length; i++) {
          var p = fit.project(pts[i][0], pts[i][1]);
          if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        if (dash) ctx.setLineDash(dash);
        ctx.stroke();
        ctx.restore();
      }

      function drawBadge(ctx, x, y, txt, bg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText(txt, x, y + 4);
        ctx.restore();
      }

      // ---- Draw Step 3: Landforms ----
      function drawLandforms(w, h) {
        ctx.fillStyle = '#d9eefc';
        ctx.fillRect(0, 0, w, h);

        var box = { x: 10, y: 10, w: w - 20, h: h - 20 };
        var fit = G.geo.fitFlat('china', box, [72, 2, 137, 55]);
        state.mapFit = fit;

        G.geo.drawFlat(ctx, 'china', fit, {
          land: '#f6f2e8',
          border: 'rgba(100,100,100,0.28)',
          borderWidth: 0.6
        });

        var catColors = { plateau: '#d87a2e', basin: '#eab308', plain: '#22c55e', hill: '#84cc16' };

        LANDFORMS.forEach(function (lf) {
          var show = state.lfCat === 'all' || state.lfCat === lf.cat;
          var isSel = state.selLf && state.selLf.id === lf.id;
          var p = fit.project(lf.lon, lf.lat);
          var pRx = fit.project(lf.lon + lf.rx, lf.lat);
          var pRy = fit.project(lf.lon, lf.lat + lf.ry);
          var rx = Math.max(12, Math.abs(pRx[0] - p[0]));
          var ry = Math.max(10, Math.abs(pRy[1] - p[1]));

          ctx.save();
          ctx.globalAlpha = show ? (isSel ? 0.85 : 0.58) : 0.12;
          ctx.beginPath();
          ctx.ellipse(p[0], p[1], rx, ry, 0, 0, Math.PI * 2);
          ctx.fillStyle = catColors[lf.cat];
          ctx.fill();
          ctx.lineWidth = isSel ? 3 : 1.5;
          ctx.strokeStyle = isSel ? '#dc2626' : '#fff';
          ctx.stroke();

          if (show || isSel) {
            ctx.globalAlpha = 1;
            ctx.font = (isSel ? 'bold 13px ' : 'bold 11px ') + FONT;
            ctx.textAlign = 'center';
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(255,255,255,0.92)';
            ctx.strokeText(lf.name, p[0], p[1] + 4);
            ctx.fillStyle = isSel ? '#b91c1c' : '#1e293b';
            ctx.fillText(lf.name, p[0], p[1] + 4);
          }
          ctx.restore();
        });
      }

      // ---- Draw Step 4: Effects of West-High East-Low ----
      function drawEffects(w, h) {
        var sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#bae6fd');
        sky.addColorStop(0.75, '#f0f9ff');
        sky.addColorStop(1, '#e0f2fe');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        var padL = 24, padR = 24, baseY = h - 54;
        var gw = w - padL - padR;

        // 3 stylized steps
        var x0 = padL, x1 = padL + gw * 0.28, x2 = padL + gw * 0.54, x3 = padL + gw * 0.78, x4 = padL + gw;
        var y1 = h * 0.34, y2 = h * 0.54, y3 = h * 0.73;

        // Sea
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(x3, baseY - 12, x4 - x3, 66);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('太平洋', (x3 + x4) / 2, baseY + 24);

        // Terrain polygon
        ctx.beginPath();
        ctx.moveTo(x0, baseY + 40);
        ctx.lineTo(x0, y1);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x1 + 18, y2);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x2 + 16, y3);
        ctx.lineTo(x3, y3);
        ctx.lineTo(x3 + 8, baseY - 12);
        ctx.lineTo(x3 + 8, baseY + 40);
        ctx.closePath();
        var tg = ctx.createLinearGradient(x0, y1, x3, baseY);
        tg.addColorStop(0, '#c26d2d');
        tg.addColorStop(0.5, '#d9a441');
        tg.addColorStop(1, '#4ade80');
        ctx.fillStyle = tg;
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Step labels inside terrain
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('第一级阶梯', (x0 + x1) / 2, y1 + 30);
        ctx.fillText('第二级阶梯', (x1 + 18 + x2) / 2, y2 + 28);
        ctx.fillStyle = '#14532d';
        ctx.fillText('第三级阶梯', (x2 + 16 + x3) / 2, y3 + 26);

        var t = state.t;
        if (state.effMode === 'climate') {
          // Moist wind arrows moving East -> West climbing steps
          for (var i = 0; i < 4; i++) {
            var prog = ((t * 0.35 + i * 0.25) % 1);
            var wx = x4 - 20 - prog * (gw * 0.78);
            var wy = y3 - 38 - Math.pow(prog, 1.35) * (y3 - y1 + 20);
            drawCloud(ctx, wx, wy, 20);
            // Rain drops beneath cloud
            ctx.strokeStyle = '#0284c7';
            ctx.lineWidth = 2;
            for (var r = -1; r <= 1; r++) {
              var ry = ((t * 60 + i * 17 + r * 7) % 24);
              ctx.beginPath();
              ctx.moveTo(wx + r * 8, wy + 12 + ry);
              ctx.lineTo(wx + r * 8 - 3, wy + 20 + ry);
              ctx.stroke();
            }
          }
          // Big curved arrow label
          ctx.fillStyle = '#0369a1';
          ctx.font = 'bold 15px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText('⬅ 海洋湿润气流顺利深入内陆，带来丰富降水', w / 2, 34);
        } else if (state.effMode === 'river') {
          // River ribbon flowing West -> East
          ctx.beginPath();
          ctx.moveTo(x0 + 20, y1);
          ctx.lineTo(x1, y1);
          ctx.lineTo(x1 + 18, y2);
          ctx.lineTo(x2, y2);
          ctx.lineTo(x2 + 16, y3);
          ctx.lineTo(x3 + 4, baseY - 10);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 8;
          ctx.lineCap = 'round';
          ctx.stroke();

          // Moving water dashes + boat on tier 3
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([10, 14]);
          ctx.lineDashOffset = -t * 50;
          ctx.stroke();
          ctx.setLineDash([]);

          var bx = x2 + 28 + ((t * 36) % Math.max(30, x3 - x2 - 48));
          ctx.font = '20px ' + FONT;
          ctx.fillText('🚢', bx, y3 - 6);

          ctx.fillStyle = '#0369a1';
          ctx.font = 'bold 15px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText('大河滚滚向东流，沟通东西水上交通 ➡', w / 2, 34);
        } else if (state.effMode === 'hydro') {
          // Waterfalls at step boundaries + spinning turbines
          ctx.beginPath();
          ctx.moveTo(x0 + 20, y1);
          ctx.lineTo(x1, y1);
          ctx.lineTo(x1 + 18, y2);
          ctx.lineTo(x2, y2);
          ctx.lineTo(x2 + 16, y3);
          ctx.lineTo(x3 + 4, baseY - 10);
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 7;
          ctx.stroke();

          var dams = [
            { x: x1 + 12, y: (y1 + y2) / 2, name: '一二级交界水电站' },
            { x: x2 + 12, y: (y2 + y3) / 2, name: '二三级交界(如三峡)' }
          ];
          dams.forEach(function (d) {
            // Dam block
            ctx.fillStyle = '#475569';
            ctx.fillRect(d.x - 10, d.y - 12, 20, 24);
            // Spinning turbine
            ctx.save();
            ctx.translate(d.x, d.y);
            ctx.rotate(t * 6);
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 3;
            for (var k = 0; k < 4; k++) {
              ctx.rotate(Math.PI / 2);
              ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, 0); ctx.stroke();
            }
            ctx.restore();
            // Lightning bolt
            ctx.font = '18px ' + FONT;
            ctx.textAlign = 'center';
            ctx.fillText('⚡', d.x, d.y - 20 - Math.sin(t * 6) * 4);
            ctx.fillStyle = '#b45309';
            ctx.font = 'bold 12px ' + FONT;
            ctx.fillText(d.name, d.x + 6, d.y - 40);
          });

          ctx.fillStyle = '#b45309';
          ctx.font = 'bold 15px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText('⚡ 阶梯交界处落差大、水流急，水能资源极其丰富！', w / 2, 34);
        }
      }

      function drawCloud(ctx, x, y, r) {
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        ctx.arc(x - r * 0.5, y, r * 0.55, 0, Math.PI * 2);
        ctx.arc(x, y - r * 0.25, r * 0.65, 0, Math.PI * 2);
        ctx.arc(x + r * 0.55, y, r * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Pointer interaction
      function onPointerDown(e) {
        var rect = cv.canvas.getBoundingClientRect();
        var px = e.clientX - rect.left;
        var py = e.clientY - rect.top;

        if (curStep === 'steps') {
          var padL = cv.w < 460 ? 44 : 58;
          var gw = cv.w - padL - 20;
          var u = (px - padL) / gw;
          if (u >= 0 && u < 0.38) {
            state.activeTier = 1;
            setCaption('【第一级阶梯】：青藏高原为主，平均海拔4000米以上，界线是昆仑山—祁连山—横断山。');
          } else if (u >= 0.38 && u < 0.66) {
            state.activeTier = 2;
            setCaption('【第二级阶梯】：高原和盆地为主，海拔1000~2000米，界线是大兴安岭—太行山—巫山—雪峰山。');
          } else if (u >= 0.66 && u <= 0.88) {
            state.activeTier = 3;
            setCaption('【第三级阶梯】：平原和丘陵为主，海拔多在500米以下，向东延伸至大陆架。');
          }
        } else if (curStep === 'mountains' && state.mapFit) {
          var best = null, bestD = 26;
          MOUNTAINS.forEach(function (m) {
            if (state.dirGroup !== 'all' && m.group !== state.dirGroup) return;
            for (var i = 0; i < m.pts.length - 1; i++) {
              var a = state.mapFit.project(m.pts[i][0], m.pts[i][1]);
              var b = state.mapFit.project(m.pts[i + 1][0], m.pts[i + 1][1]);
              var d = distToSegment(px, py, a[0], a[1], b[0], b[1]);
              if (d < bestD) { bestD = d; best = m; }
            }
          });
          if (best) {
            state.selMtn = best;
            setCaption('【' + best.name + '】（' + best.dir + '）：' + best.desc + '。');
          }
        } else if (curStep === 'landforms' && state.mapFit) {
          var bestLf = null, bestLd = 42;
          LANDFORMS.forEach(function (lf) {
            if (state.lfCat !== 'all' && lf.cat !== state.lfCat) return;
            var p = state.mapFit.project(lf.lon, lf.lat);
            var d = Math.hypot(px - p[0], py - p[1]);
            if (d < bestLd) { bestLd = d; bestLf = lf; }
          });
          if (bestLf) {
            state.selLf = bestLf;
            setCaption('【' + bestLf.name + '】：' + bestLf.desc + '。');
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
          if (curStep === 'steps' && state.reveal < 1) {
            state.reveal = Math.min(1, state.reveal + dt * 0.45);
            if (state._stepsSlider) state._stepsSlider.value = String(Math.round(state.reveal * 100));
          }
        }

        ctx.clearRect(0, 0, cv.w, cv.h);
        if (curStep === 'steps') drawSteps(cv.w, cv.h);
        else if (curStep === 'mountains') drawMountains(cv.w, cv.h);
        else if (curStep === 'landforms') drawLandforms(cv.w, cv.h);
        else drawEffects(cv.w, cv.h);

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
