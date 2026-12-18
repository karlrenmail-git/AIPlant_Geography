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

  function arrow(ctx, x1, y1, x2, y2, color, lw) {
    var ang = Math.atan2(y2 - y1, x2 - x1);
    var head = Math.max(8, (lw || 3) * 2.8);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - Math.cos(ang) * head * 0.6, y2 - Math.sin(ang) * head * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(ang - 0.45) * head, y2 - Math.sin(ang - 0.45) * head);
    ctx.lineTo(x2 - Math.cos(ang + 0.45) * head, y2 - Math.sin(ang + 0.45) * head);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Stylized continents for Pangaea -> Present drift (coords relative to center, normalized to [-1,1])
  var CONTINENTS = [
    {
      name: '北美洲', color: '#7bc96f',
      pts: [[-0.55,-0.55],[-0.1,-0.62],[0.45,-0.35],[0.35,0.1],[0.08,0.45],[-0.15,0.52],[-0.35,0.25],[-0.45,-0.1]],
      p0: { x: -0.17, y: -0.24, r: 0.12, s: 0.17 },
      p1: { x: -0.56, y: -0.32, r: 0.0, s: 0.17 }
    },
    {
      name: '南美洲', color: '#63b87a',
      pts: [[-0.3,-0.52],[0.15,-0.45],[0.48,-0.08],[0.25,0.28],[0.0,0.62],[-0.18,0.55],[-0.25,0.1],[-0.38,-0.25]],
      p0: { x: -0.11, y: 0.21, r: -0.22, s: 0.15 },
      p1: { x: -0.40, y: 0.28, r: 0.0, s: 0.15 }
    },
    {
      name: '亚欧大陆', color: '#8ad46e',
      pts: [[-0.65,-0.35],[0.1,-0.48],[0.68,-0.32],[0.72,0.15],[0.35,0.38],[-0.15,0.28],[-0.55,0.32],[-0.68,0.0]],
      p0: { x: 0.22, y: -0.22, r: -0.08, s: 0.24 },
      p1: { x: 0.36, y: -0.32, r: 0.0, s: 0.24 }
    },
    {
      name: '非洲', color: '#e5b95c',
      pts: [[-0.45,-0.48],[0.18,-0.45],[0.48,-0.12],[0.35,0.22],[0.08,0.58],[-0.18,0.52],[-0.22,0.08],[-0.52,-0.12]],
      p0: { x: 0.08, y: 0.14, r: 0.06, s: 0.17 },
      p1: { x: 0.09, y: 0.15, r: 0.0, s: 0.17 }
    },
    {
      name: '印度', color: '#f09d51',
      pts: [[-0.35,-0.35],[0.35,-0.35],[0.05,0.55]],
      p0: { x: 0.20, y: 0.38, r: 0.35, s: 0.075 },
      p1: { x: 0.38, y: 0.06, r: 0.0, s: 0.075 }
    },
    {
      name: '澳大利亚', color: '#e88b6d',
      pts: [[-0.48,-0.25],[0.15,-0.42],[0.52,-0.1],[0.42,0.35],[-0.25,0.38],[-0.52,0.1]],
      p0: { x: 0.31, y: 0.48, r: -0.35, s: 0.105 },
      p1: { x: 0.63, y: 0.42, r: 0.0, s: 0.105 }
    },
    {
      name: '南极洲', color: '#d8eef9',
      pts: [[-0.65,-0.18],[0.0,-0.35],[0.62,-0.15],[0.55,0.28],[-0.15,0.35],[-0.62,0.2]],
      p0: { x: 0.06, y: 0.54, r: 0.05, s: 0.14 },
      p1: { x: 0.05, y: 0.78, r: 0.0, s: 0.16 }
    }
  ];

  // Six major plates (rough lon/lat polygons for visual overlay + info)
  var PLATES = [
    {
      id: 'eurasia', name: '亚欧板块', color: 'rgba(99,190,115,0.42)', stroke: '#2e8b57',
      label: [80, 50],
      desc: '包括亚洲大部分和欧洲，与印度洋板块挤压隆起喜马拉雅山脉。',
      poly: [[-20,75],[60,78],[145,70],[142,40],[122,22],[95,20],[65,30],[38,36],[-10,36],[-25,62]]
    },
    {
      id: 'africa', name: '非洲板块', color: 'rgba(245,180,70,0.42)', stroke: '#c97b10',
      label: [20, 5],
      desc: '包括非洲大陆和周边部分大西洋、印度洋，内部有东非大裂谷。',
      poly: [[-20,36],[36,36],[43,12],[55,-10],[45,-48],[-15,-48],[-25,0]]
    },
    {
      id: 'indo', name: '印度洋板块', color: 'rgba(244,124,108,0.42)', stroke: '#c93c2b',
      label: [95, -18],
      desc: '既包括印度洋，又包括印度半岛、阿拉伯半岛和澳大利亚大陆！',
      poly: [[36,34],[65,30],[95,20],[115,-5],[155,-10],[175,-45],[110,-52],[55,-45],[43,12]]
    },
    {
      id: 'pacific', name: '太平洋板块', color: 'rgba(74,163,255,0.40)', stroke: '#1d6ec2',
      label: [-145, 5],
      desc: '六大板块中几乎全部是海洋的板块，边缘火山地震非常活跃！',
      poly: [[142,55],[178,55],[178,-55],[155,-10],[122,22],[142,40]],
      poly2: [[-180,55],[-115,30],[-105,-55],[-180,-55]]
    },
    {
      id: 'america', name: '美洲板块', color: 'rgba(155,126,238,0.40)', stroke: '#6c47c2',
      label: [-85, 25],
      desc: '包括北美洲、南美洲和部分大西洋，西缘与太平洋板块挤压形成科迪勒拉山系。',
      poly: [[-165,70],[-25,75],[-25,0],[-15,-55],[-78,-58],[-115,30],[-165,55]]
    },
    {
      id: 'antarctica', name: '南极洲板块', color: 'rgba(130,210,235,0.48)', stroke: '#2c8fa8',
      label: [10, -56],
      desc: '以南极洲为中心，四周被大洋包围。',
      poly: [[-180,-55],[-15,-48],[55,-45],[110,-52],[180,-55],[180,-60],[-180,-60]]
    }
  ];

  // Volcano & earthquake belt paths (lon, lat)
  var BELT_PACIFIC_W = [[160,55],[144,42],[138,35],[122,24],[125,8],[135,-5],[165,-15],[178,-35]];
  var BELT_PACIFIC_E = [[-165,55],[-135,55],[-122,40],[-108,20],[-85,8],[-72,-15],[-72,-45]];
  var BELT_MED = [[-8,36],[15,38],[35,38],[52,33],[75,34],[92,28],[102,12],[112,-7],[128,-6]];

  GEO.anims.register('drift', {
    title: '海陆的变迁',
    create: function (el, opts) {
      opts = opts || {};
      el.innerHTML = '';
      var root = G.util.el('div', 'an-drift-root');
      root.style.cssText = 'font-family:' + FONT + ';color:#1e293b;user-select:none;';
      el.appendChild(root);

      var STEPS = [
        { id: 'sea', label: '🌊 沧海桑田' },
        { id: 'drift', label: '🧩 大陆漂移' },
        { id: 'plates', label: '🗺️ 六大板块' },
        { id: 'move', label: '⛰️ 挤压与张裂' },
        { id: 'quake', label: '🌋 火山地震带' }
      ];
      var step = STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'sea';

      // Tabs
      var tabBar = G.util.el('div', 'an-drift-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);
      var tabBtns = {};
      STEPS.forEach(function (s) {
        var b = G.util.el('button', 'an-drift-tab', s.label);
        b.style.cssText = 'border:none;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';transition:all .15s;';
        b.onclick = function () { setStep(s.id); };
        tabBar.appendChild(b);
        tabBtns[s.id] = b;
      });

      // Canvas wrap
      var cvWrap = G.util.el('div', 'an-drift-cv');
      cvWrap.style.cssText = 'border-radius:12px;overflow:hidden;background:#e8f4fd;border:1px solid #d5e6f5;';
      root.appendChild(cvWrap);
      var cv = G.util.canvas(cvWrap, 0.58, 460);

      // Controls bar
      var ctrl = G.util.el('div', 'an-drift-ctrl');
      ctrl.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:8px;padding:8px 12px;background:#f4f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrl);

      // Caption
      var cap = G.util.el('div', 'an-drift-cap');
      cap.style.cssText = 'margin-top:8px;padding:8px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.5;color:#334155;';
      root.appendChild(cap);

      // State
      var state = {
        seaMode: 'uplift', // 'uplift' or 'sealevel'
        seaT: 0.65,
        driftT: 0.0,
        playing: false,
        plateSel: 'eurasia',
        moveMode: 'collide', // 'collide' or 'spread'
        moveT: 0.5,
        quakeFilter: 'all', // 'all', 'pacific', 'med'
        quakePlay: true,
        time: 0
      };

      var sliderEl = null, playBtnEl = null, valLabelEl = null;

      function btnStyle(active) {
        return 'border:none;border-radius:8px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';' +
          (active ? 'background:#2563eb;color:#fff;' : 'background:#e2e8f0;color:#334155;');
      }

      function buildControls() {
        ctrl.innerHTML = '';
        sliderEl = null; playBtnEl = null; valLabelEl = null;
        if (step === 'sea') {
          var b1 = G.util.el('button', '', '🏔️ 喜马拉雅山化石');
          b1.style.cssText = btnStyle(state.seaMode === 'uplift');
          b1.onclick = function () { state.seaMode = 'uplift'; state.seaT = 0; state.playing = true; buildControls(); };
          var b2 = G.util.el('button', '', '🌊 海平面升降');
          b2.style.cssText = btnStyle(state.seaMode === 'sealevel');
          b2.onclick = function () { state.seaMode = 'sealevel'; state.seaT = 0; state.playing = true; buildControls(); };
          playBtnEl = G.util.el('button', '', state.playing ? '⏸ 暂停' : '▶ 播放');
          playBtnEl.style.cssText = btnStyle(false);
          playBtnEl.onclick = function () { state.playing = !state.playing; if (state.playing && state.seaT >= 0.99) state.seaT = 0; playBtnEl.textContent = state.playing ? '⏸ 暂停' : '▶ 播放'; };
          var lbl = G.util.el('span', '', '演变进度：');
          sliderEl = G.util.el('input');
          sliderEl.type = 'range'; sliderEl.min = 0; sliderEl.max = 100; sliderEl.value = Math.round(state.seaT * 100);
          sliderEl.style.cssText = 'flex:1;min-width:110px;accent-color:#2563eb;';
          sliderEl.oninput = function () { state.seaT = sliderEl.value / 100; state.playing = false; playBtnEl.textContent = '▶ 播放'; };
          ctrl.appendChild(b1); ctrl.appendChild(b2); ctrl.appendChild(playBtnEl); ctrl.appendChild(lbl); ctrl.appendChild(sliderEl);
        } else if (step === 'drift') {
          playBtnEl = G.util.el('button', '', state.playing ? '⏸ 暂停' : '▶ 播放漂移');
          playBtnEl.style.cssText = btnStyle(true);
          playBtnEl.onclick = function () {
            state.playing = !state.playing;
            if (state.playing && state.driftT >= 0.99) state.driftT = 0;
            playBtnEl.textContent = state.playing ? '⏸ 暂停' : '▶ 播放漂移';
          };
          var lbl2 = G.util.el('span', '', '时间：');
          sliderEl = G.util.el('input');
          sliderEl.type = 'range'; sliderEl.min = 0; sliderEl.max = 100; sliderEl.value = Math.round(state.driftT * 100);
          sliderEl.style.cssText = 'flex:1;min-width:120px;accent-color:#2563eb;';
          sliderEl.oninput = function () { state.driftT = sliderEl.value / 100; state.playing = false; playBtnEl.textContent = '▶ 播放漂移'; };
          valLabelEl = G.util.el('span', '', '');
          valLabelEl.style.cssText = 'font-weight:700;color:#1d4ed8;min-width:90px;';
          ctrl.appendChild(playBtnEl); ctrl.appendChild(lbl2); ctrl.appendChild(sliderEl); ctrl.appendChild(valLabelEl);
        } else if (step === 'plates') {
          var tip = G.util.el('span', '', '点击选择板块：');
          ctrl.appendChild(tip);
          PLATES.forEach(function (pl) {
            var b = G.util.el('button', '', pl.name);
            b.style.cssText = btnStyle(state.plateSel === pl.id);
            b.onclick = function () { state.plateSel = pl.id; buildControls(); };
            ctrl.appendChild(b);
          });
        } else if (step === 'move') {
          var m1 = G.util.el('button', '', '⛰️ 碰撞挤压（造山）');
          m1.style.cssText = btnStyle(state.moveMode === 'collide');
          m1.onclick = function () { state.moveMode = 'collide'; state.moveT = 0; state.playing = true; buildControls(); };
          var m2 = G.util.el('button', '', '🌊 张裂拉伸（裂谷/海洋）');
          m2.style.cssText = btnStyle(state.moveMode === 'spread');
          m2.onclick = function () { state.moveMode = 'spread'; state.moveT = 0; state.playing = true; buildControls(); };
          playBtnEl = G.util.el('button', '', state.playing ? '⏸ 暂停' : '▶ 播放');
          playBtnEl.style.cssText = btnStyle(false);
          playBtnEl.onclick = function () { state.playing = !state.playing; if (state.playing && state.moveT >= 0.99) state.moveT = 0; playBtnEl.textContent = state.playing ? '⏸ 暂停' : '▶ 播放'; };
          sliderEl = G.util.el('input');
          sliderEl.type = 'range'; sliderEl.min = 0; sliderEl.max = 100; sliderEl.value = Math.round(state.moveT * 100);
          sliderEl.style.cssText = 'flex:1;min-width:100px;accent-color:#2563eb;';
          sliderEl.oninput = function () { state.moveT = sliderEl.value / 100; state.playing = false; playBtnEl.textContent = '▶ 播放'; };
          ctrl.appendChild(m1); ctrl.appendChild(m2); ctrl.appendChild(playBtnEl); ctrl.appendChild(sliderEl);
        } else if (step === 'quake') {
          var qOpts = [['all', '全部地震带'], ['pacific', '环太平洋带'], ['med', '地中海-喜马拉雅带']];
          qOpts.forEach(function (q) {
            var b = G.util.el('button', '', q[1]);
            b.style.cssText = btnStyle(state.quakeFilter === q[0]);
            b.onclick = function () { state.quakeFilter = q[0]; buildControls(); };
            ctrl.appendChild(b);
          });
          playBtnEl = G.util.el('button', '', state.quakePlay ? '⏸ 暂停波动' : '▶ 播放波动');
          playBtnEl.style.cssText = btnStyle(false);
          playBtnEl.onclick = function () { state.quakePlay = !state.quakePlay; playBtnEl.textContent = state.quakePlay ? '⏸ 暂停波动' : '▶ 播放波动'; };
          ctrl.appendChild(playBtnEl);
        }
      }

      function updateCaption() {
        if (step === 'sea') {
          if (state.seaMode === 'uplift') {
            cap.textContent = '沧海桑田：喜马拉雅山原本是一片海洋，经过漫长的地壳抬升变成世界最高山脉，所以山顶还能找到海洋生物化石！';
          } else {
            cap.textContent = '海平面升降也会引起海陆变迁：我国东部海底发现了古河道和水井遗迹，说明这里曾经是陆地！';
          }
        } else if (step === 'drift') {
          var ma = Math.round((1 - state.driftT) * 200);
          cap.textContent = ma > 150
            ? '魏格纳提出“大陆漂移说”：约 2 亿年前，所有大陆连在一起叫“泛大陆”，注意看南美洲东岸和非洲西岸多吻合！'
            : (ma > 30 ? '泛大陆不断分裂，大西洋逐渐张开，印度板块一路向北漂移，撞向亚欧大陆！' : '经过约 2 亿年的缓慢漂移，最终形成了今天七大洲、四大洋的分布格局。');
        } else if (step === 'plates') {
          var pl = PLATES.filter(function (p) { return p.id === state.plateSel; })[0] || PLATES[0];
          cap.textContent = pl.name + '：' + pl.desc + '（板块内部比较稳定，交界处地壳活跃。）';
        } else if (step === 'move') {
          if (state.moveMode === 'collide') {
            cap.textContent = '板块碰撞挤压：两大板块迎面相撞，岩层弯曲隆起，形成高大的山脉（如喜马拉雅山脉）。';
          } else {
            cap.textContent = '板块张裂拉伸：岩浆上涌，地表裂开形成裂谷，海水灌入后不断扩张形成新的海洋（如东非大裂谷、红海、大西洋）。';
          }
        } else if (step === 'quake') {
          cap.textContent = '世界火山和地震主要集中在板块交界地带：环太平洋火山地震带 & 地中海—喜马拉雅火山地震带。';
        }
      }

      function setStep(s) {
        step = s;
        state.playing = false;
        STEPS.forEach(function (it) {
          var b = tabBtns[it.id];
          b.style.background = it.id === step ? '#2563eb' : '#e2e8f0';
          b.style.color = it.id === step ? '#fff' : '#334155';
        });
        buildControls();
        updateCaption();
      }

      // Click on plates map to select plate
      function onPointerDown(e) {
        if (step !== 'plates') return;
        var rect = cv.canvas.getBoundingClientRect();
        var x = e.clientX - rect.left, y = e.clientY - rect.top;
        var fit = G.geo.fitFlat('world', { x: 8, y: 8, w: cv.w - 16, h: cv.h - 16 });
        var best = null, bestD = 9999;
        PLATES.forEach(function (pl) {
          var p = fit.project(pl.label[0], pl.label[1]);
          var d = Math.hypot(p[0] - x, p[1] - y);
          if (d < bestD && d < 90) { bestD = d; best = pl.id; }
        });
        if (best) { state.plateSel = best; buildControls(); updateCaption(); }
      }
      cv.canvas.addEventListener('pointerdown', onPointerDown);

      // ---- Draw functions ----
      function drawSea(ctx, w, h) {
        var t = state.seaT;
        // Sky
        var sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
        sky.addColorStop(0, '#8ad3ff'); sky.addColorStop(1, '#dcf3ff');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

        if (state.seaMode === 'uplift') {
          var seaY = h * 0.56 + t * h * 0.14;
          // Water
          ctx.fillStyle = '#3898e8';
          ctx.fillRect(0, seaY, w, h - seaY);
          // Mountain rising from seafloor
          var peakY = h * 0.72 - t * h * 0.54;
          ctx.beginPath();
          ctx.moveTo(0, h);
          ctx.lineTo(0, h * 0.74);
          ctx.quadraticCurveTo(w * 0.25, h * 0.72, w * 0.38, peakY + (h * 0.72 - peakY) * 0.35);
          ctx.lineTo(w * 0.5, peakY);
          ctx.lineTo(w * 0.64, peakY + (h * 0.72 - peakY) * 0.38);
          ctx.quadraticCurveTo(w * 0.78, h * 0.72, w, h * 0.74);
          ctx.lineTo(w, h);
          ctx.closePath();
          var mg = ctx.createLinearGradient(0, peakY, 0, h);
          mg.addColorStop(0, '#8b7355'); mg.addColorStop(0.5, '#a68966'); mg.addColorStop(1, '#6b5344');
          ctx.fillStyle = mg; ctx.fill();
          ctx.strokeStyle = '#5a4332'; ctx.lineWidth = 2; ctx.stroke();

          // Snow cap when high
          if (t > 0.55) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, (t - 0.55) * 2.5);
            ctx.beginPath();
            ctx.moveTo(w * 0.5, peakY);
            ctx.lineTo(w * 0.455, peakY + h * 0.11);
            ctx.lineTo(w * 0.49, peakY + h * 0.085);
            ctx.lineTo(w * 0.515, peakY + h * 0.115);
            ctx.lineTo(w * 0.55, peakY + h * 0.105);
            ctx.closePath();
            ctx.fillStyle = '#ffffff'; ctx.fill();
            ctx.restore();
          }

          // Fossil (ammonite spiral) riding up to the summit!
          var fx = w * 0.52, fy = peakY + 26 + (1 - t) * 14;
          ctx.save();
          ctx.translate(fx, fy);
          ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2);
          ctx.fillStyle = '#fef3c7'; ctx.fill();
          ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2; ctx.stroke();
          // Spiral shell
          ctx.beginPath();
          for (var a = 0; a < Math.PI * 4.2; a += 0.25) {
            var rr = a * 0.85;
            if (a === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
            else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2; ctx.stroke();
          ctx.restore();

          // Uplift arrows
          if (t > 0.05 && t < 0.95) {
            arrow(ctx, w * 0.22, h * 0.88, w * 0.36, h * 0.84, '#ef4444', 4);
            arrow(ctx, w * 0.78, h * 0.88, w * 0.64, h * 0.84, '#ef4444', 4);
            arrow(ctx, w * 0.5, h * 0.88, w * 0.5, h * 0.75, '#ef4444', 4);
          }

          // Labels
          var stageTxt = t < 0.25 ? '数千万年前：古地中海海底' : (t < 0.75 ? '地壳受挤压不断抬升…' : '今天：喜马拉雅山顶发现海洋化石！');
          pill(ctx, stageTxt, w * 0.5, 24, '#ffffff', '#1e3a8a', 14);
          pill(ctx, '🐚 海洋生物化石', Math.min(w - 80, fx + 72), Math.max(54, fy - 4), '#fef3c7', '#92400e', 13);
          if (t < 0.7) pill(ctx, '🌊 古海洋', w * 0.16, seaY + 24, 'rgba(255,255,255,0.88)', '#0369a1', 13);
        } else {
          // Sea level rise over ancient riverbed & forest
          var waterY = h * 0.78 - t * h * 0.36;
          // Land profile
          ctx.beginPath();
          ctx.moveTo(0, h);
          ctx.lineTo(0, h * 0.45);
          ctx.lineTo(w * 0.28, h * 0.50);
          ctx.lineTo(w * 0.52, h * 0.66);
          ctx.lineTo(w * 0.60, h * 0.72);
          ctx.lineTo(w * 0.68, h * 0.66);
          ctx.lineTo(w, h * 0.70);
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.fillStyle = '#a3b18a'; ctx.fill();
          ctx.strokeStyle = '#588157'; ctx.lineWidth = 2; ctx.stroke();

          // Ancient well & riverbed marker
          var rx = w * 0.60, ry = h * 0.69;
          ctx.fillStyle = '#78716c';
          ctx.fillRect(rx - 10, ry - 12, 20, 14);
          ctx.fillStyle = '#44403c';
          ctx.fillRect(rx - 6, ry - 8, 12, 10);

          // Tree on higher ground
          ctx.fillStyle = '#7c4a21'; ctx.fillRect(w * 0.18 - 4, h * 0.39, 8, 22);
          ctx.beginPath(); ctx.arc(w * 0.18, h * 0.36, 16, 0, Math.PI * 2);
          ctx.fillStyle = '#2d9d5c'; ctx.fill();

          // Rising ocean
          ctx.fillStyle = 'rgba(37, 138, 224, 0.72)';
          ctx.fillRect(0, waterY, w, h - waterY);
          // Waves
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
          ctx.beginPath();
          for (var wx = 0; wx <= w; wx += 20) {
            ctx.moveTo(wx, waterY + 2);
            ctx.quadraticCurveTo(wx + 10, waterY - 4, wx + 20, waterY + 2);
          }
          ctx.stroke();

          pill(ctx, t < 0.35 ? '海平面较低：露出大片陆地与古河道' : '海平面上升：古河道与水井被海水淹没！', w * 0.5, 24, '#ffffff', '#1e3a8a', 14);
          pill(ctx, '古河道/水井遗迹', Math.min(w - 75, rx), ry + 26, '#fff7ed', '#9a3412', 13);
          pill(ctx, '海平面', w * 0.85, Math.max(54, waterY - 14), '#e0f2fe', '#0369a1', 13);
        }
      }

      function drawDrift(ctx, w, h) {
        var t = state.driftT;
        // Ocean bg
        var og = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, w * 0.65);
        og.addColorStop(0, '#58b4f5'); og.addColorStop(1, '#256fb8');
        ctx.fillStyle = og; ctx.fillRect(0, 0, w, h);

        // Subtle grid
        ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1;
        for (var gx = 0; gx < w; gx += w / 8) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
        for (var gy = 0; gy < h; gy += h / 6) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

        var cx = w * 0.5, cy = h * 0.52;
        var sx = w * 0.44, sy = h * 0.44;
        var scaleBase = Math.min(w, h) * 0.85;

        // Draw continents
        CONTINENTS.forEach(function (c) {
          var x = cx + G.util.lerp(c.p0.x, c.p1.x, t) * sx;
          var y = cy + G.util.lerp(c.p0.y, c.p1.y, t) * sy;
          var rot = G.util.lerp(c.p0.r, c.p1.r, t);
          var sc = G.util.lerp(c.p0.s, c.p1.s, t) * scaleBase;

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rot);
          ctx.beginPath();
          for (var i = 0; i < c.pts.length; i++) {
            var px = c.pts[i][0] * sc, py = c.pts[i][1] * sc;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = c.color;
          ctx.fill();
          ctx.strokeStyle = '#335c3d';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();

          // Label
          ctx.save();
          ctx.font = 'bold 13px ' + FONT;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 3;
          ctx.strokeText(c.name, x, y);
          ctx.fillText(c.name, x, y);
          ctx.restore();
        });

        // Highlight matching coastline between South America & Africa when near Pangaea
        if (t < 0.35) {
          var mx = cx - 0.01 * sx, my = cy + 0.16 * sy;
          ctx.save();
          ctx.globalAlpha = 1 - t / 0.35;
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 3;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(mx, my, Math.min(w, h) * 0.09, 0, Math.PI * 2);
          ctx.stroke();
          pill(ctx, '🧩 轮廓惊人吻合！', mx - Math.min(w * 0.16, 110), my - 4, '#fee2e2', '#b91c1c', 13);
          ctx.restore();
        }

        // Atlantic ocean label when opened
        if (t > 0.65) {
          ctx.save();
          ctx.globalAlpha = (t - 0.65) / 0.35;
          pill(ctx, '大西洋形成', cx - sx * 0.18, cy + sy * 0.02, 'rgba(255,255,255,0.85)', '#0369a1', 13);
          ctx.restore();
        }

        var ma = Math.round((1 - t) * 200);
        var title = ma === 0 ? '今天（现代海陆分布）' : ('约 ' + ma + ' 百万年前' + (ma >= 180 ? '（泛大陆）' : '（分裂漂移中）'));
        pill(ctx, title, w * 0.5, 22, '#ffffff', '#1e3a8a', 14);
        if (valLabelEl) valLabelEl.textContent = ma === 0 ? '今天' : (ma + ' 百万年前');
      }

      function drawPoly(ctx, fit, pts, fill, stroke, lw, dash) {
        ctx.save();
        ctx.beginPath();
        for (var i = 0; i < pts.length; i++) {
          var p = fit.project(pts[i][0], pts[i][1]);
          if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
        }
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lw || 2;
          if (dash) ctx.setLineDash(dash);
          ctx.stroke();
        }
        ctx.restore();
      }

      function drawPlates(ctx, w, h) {
        ctx.fillStyle = '#cfe8fc'; ctx.fillRect(0, 0, w, h);
        var fit = G.geo.fitFlat('world', { x: 8, y: 34, w: w - 16, h: h - 42 });
        G.geo.drawFlat(ctx, 'world', fit, { land: '#dce8cf', border: 'rgba(60,80,60,0.35)', borderWidth: 0.6 });

        PLATES.forEach(function (pl) {
          var sel = pl.id === state.plateSel;
          var lw = sel ? 3 : 1.5;
          var fill = sel ? pl.color.replace(/0\.\d+\)/, '0.62)') : pl.color;
          drawPoly(ctx, fit, pl.poly, fill, pl.stroke, lw, sel ? null : [5, 3]);
          if (pl.poly2) drawPoly(ctx, fit, pl.poly2, fill, pl.stroke, lw, sel ? null : [5, 3]);
        });

        // Labels
        PLATES.forEach(function (pl) {
          var sel = pl.id === state.plateSel;
          var p = fit.project(pl.label[0], pl.label[1]);
          var lx = G.util.clamp(p[0], 54, w - 54);
          var ly = G.util.clamp(p[1], 48, h - 18);
          pill(ctx, pl.name, lx, ly, sel ? '#2563eb' : 'rgba(255,255,255,0.92)', sel ? '#fff' : '#1e293b', 13);
        });

        pill(ctx, '全球六大板块示意图（点击板块查看特点）', w * 0.5, 18, '#ffffff', '#1e3a8a', 13);
      }

      function drawMove(ctx, w, h) {
        var t = state.moveT;
        // Sky
        var sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
        sky.addColorStop(0, '#bae6fd'); sky.addColorStop(1, '#f0f9ff');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

        // Mantle magma layer at bottom
        var mantleY = h * 0.68;
        var mag = ctx.createLinearGradient(0, mantleY, 0, h);
        mag.addColorStop(0, '#f97316'); mag.addColorStop(1, '#b91c1c');
        ctx.fillStyle = mag; ctx.fillRect(0, mantleY, w, h - mantleY);

        if (state.moveMode === 'collide') {
          var shift = t * w * 0.10;
          var peakH = t * h * 0.34;
          // Left plate
          ctx.beginPath();
          ctx.moveTo(0, h * 0.52);
          ctx.lineTo(w * 0.44 - shift * 0.3, h * 0.52);
          ctx.quadraticCurveTo(w * 0.48, h * 0.52 - peakH, w * 0.5, h * 0.52 - peakH);
          ctx.lineTo(w * 0.5, mantleY + 12);
          ctx.lineTo(0, mantleY + 12);
          ctx.closePath();
          ctx.fillStyle = '#c49a6c'; ctx.fill();
          ctx.strokeStyle = '#6b4c2a'; ctx.lineWidth = 2; ctx.stroke();

          // Right plate
          ctx.beginPath();
          ctx.moveTo(w, h * 0.52);
          ctx.lineTo(w * 0.56 + shift * 0.3, h * 0.52);
          ctx.quadraticCurveTo(w * 0.52, h * 0.52 - peakH, w * 0.5, h * 0.52 - peakH);
          ctx.lineTo(w * 0.5, mantleY + 12);
          ctx.lineTo(w, mantleY + 12);
          ctx.closePath();
          ctx.fillStyle = '#b08968'; ctx.fill();
          ctx.strokeStyle = '#6b4c2a'; ctx.lineWidth = 2; ctx.stroke();

          // Green crust top
          ctx.beginPath();
          ctx.moveTo(0, h * 0.52);
          ctx.lineTo(w * 0.38, h * 0.52);
          ctx.quadraticCurveTo(w * 0.46, h * 0.52 - peakH, w * 0.5, h * 0.52 - peakH);
          ctx.quadraticCurveTo(w * 0.54, h * 0.52 - peakH, w * 0.62, h * 0.52);
          ctx.lineTo(w, h * 0.52);
          ctx.strokeStyle = '#3f9c54'; ctx.lineWidth = 6; ctx.stroke();

          // Push arrows
          arrow(ctx, w * 0.14, h * 0.61, w * 0.36, h * 0.61, '#dc2626', 4);
          arrow(ctx, w * 0.86, h * 0.61, w * 0.64, h * 0.61, '#dc2626', 4);
          if (t > 0.2) arrow(ctx, w * 0.5, h * 0.55 - peakH * 0.3, w * 0.5, h * 0.46 - peakH, '#dc2626', 3.5);

          pill(ctx, '板块碰撞挤压 → 隆起形成山脉', w * 0.5, 22, '#ffffff', '#b91c1c', 14);
          pill(ctx, '板块 A', w * 0.18, h * 0.44, 'rgba(255,255,255,0.9)', '#334155', 13);
          pill(ctx, '板块 B', w * 0.82, h * 0.44, 'rgba(255,255,255,0.9)', '#334155', 13);
          if (t > 0.45) pill(ctx, '🏔️ 高大山脉（如喜马拉雅山）', w * 0.5, Math.max(54, h * 0.42 - peakH), '#fef3c7', '#92400e', 13);
          pill(ctx, '炙热地幔岩浆', w * 0.5, h * 0.86, 'rgba(255,255,255,0.88)', '#b91c1c', 13);
        } else {
          // Spreading / divergence
          var gap = t * w * 0.22;
          // Water filling the rift when gap grows
          if (t > 0.35) {
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(w * 0.5 - gap - 8, h * 0.55, gap * 2 + 16, mantleY - h * 0.52);
          }
          // Rising magma plume in center
          ctx.beginPath();
          ctx.moveTo(w * 0.5 - gap * 0.55 - 10, mantleY + 10);
          ctx.quadraticCurveTo(w * 0.5, h * 0.64 - t * 14, w * 0.5 + gap * 0.55 + 10, mantleY + 10);
          ctx.closePath();
          ctx.fillStyle = '#fb923c'; ctx.fill();

          // Left plate
          ctx.fillStyle = '#c49a6c';
          ctx.fillRect(0, h * 0.50, w * 0.5 - gap, mantleY - h * 0.48);
          ctx.strokeStyle = '#6b4c2a'; ctx.lineWidth = 2;
          ctx.strokeRect(0, h * 0.50, w * 0.5 - gap, mantleY - h * 0.48);
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(0, h * 0.49, w * 0.5 - gap, 8);

          // Right plate
          ctx.fillStyle = '#b08968';
          ctx.fillRect(w * 0.5 + gap, h * 0.50, w * 0.5 - gap, mantleY - h * 0.48);
          ctx.strokeStyle = '#6b4c2a'; ctx.lineWidth = 2;
          ctx.strokeRect(w * 0.5 + gap, h * 0.50, w * 0.5 - gap, mantleY - h * 0.48);
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(w * 0.5 + gap, h * 0.49, w * 0.5 - gap, 8);

          // Pull arrows
          arrow(ctx, w * 0.36 - gap * 0.4, h * 0.60, w * 0.14, h * 0.60, '#2563eb', 4);
          arrow(ctx, w * 0.64 + gap * 0.4, h * 0.60, w * 0.86, h * 0.60, '#2563eb', 4);
          arrow(ctx, w * 0.5, h * 0.86, w * 0.5, h * 0.68, '#fef08a', 3.5);

          pill(ctx, '板块张裂拉伸 → 形成裂谷与新海洋', w * 0.5, 22, '#ffffff', '#1d4ed8', 14);
          if (t < 0.4) {
            pill(ctx, '裂谷形成（如东非大裂谷）', w * 0.5, h * 0.38, '#fef3c7', '#92400e', 13);
          } else {
            pill(ctx, '🌊 新海洋扩张（如红海、大西洋）', w * 0.5, h * 0.38, '#e0f2fe', '#0369a1', 13);
          }
          pill(ctx, '岩浆上涌', w * 0.5, h * 0.90, 'rgba(255,255,255,0.88)', '#b91c1c', 13);
        }
      }

      function drawBelt(ctx, fit, pts, color, pulse) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        for (var i = 0; i < pts.length; i++) {
          var p = fit.project(pts[i][0], pts[i][1]);
          if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        // Volcanoes & earthquake ripples along belt
        for (var j = 0; j < pts.length; j++) {
          var q = fit.project(pts[j][0], pts[j][1]);
          var ph = (pulse + j * 0.27) % 1;
          ctx.beginPath();
          ctx.arc(q[0], q[1], 4 + ph * 11, 0, Math.PI * 2);
          ctx.strokeStyle = color;
          ctx.globalAlpha = 1 - ph;
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.globalAlpha = 1;
          // Small volcano triangle
          ctx.beginPath();
          ctx.moveTo(q[0], q[1] - 5);
          ctx.lineTo(q[0] - 4.5, q[1] + 4);
          ctx.lineTo(q[0] + 4.5, q[1] + 4);
          ctx.closePath();
          ctx.fillStyle = color;
          ctx.fill();
        }
        ctx.restore();
      }

      function drawQuake(ctx, w, h) {
        ctx.fillStyle = '#cfe8fc'; ctx.fillRect(0, 0, w, h);
        var fit = G.geo.fitFlat('world', { x: 8, y: 34, w: w - 16, h: h - 42 });
        G.geo.drawFlat(ctx, 'world', fit, { land: '#b9dca0', border: 'rgba(60,80,60,0.3)', borderWidth: 0.6 });

        var pulse = (state.time * 0.6) % 1;
        if (state.quakeFilter === 'all' || state.quakeFilter === 'pacific') {
          drawBelt(ctx, fit, BELT_PACIFIC_W, '#ef4444', pulse);
          drawBelt(ctx, fit, BELT_PACIFIC_E, '#ef4444', pulse);
          var pw = fit.project(142, 18);
          pill(ctx, '🌋 环太平洋火山地震带', G.util.clamp(pw[0], 84, w - 84), G.util.clamp(pw[1], 52, h - 22), '#fee2e2', '#b91c1c', 13);
        }
        if (state.quakeFilter === 'all' || state.quakeFilter === 'med') {
          drawBelt(ctx, fit, BELT_MED, '#d97706', pulse);
          var pm = fit.project(58, 34);
          pill(ctx, '🌋 地中海—喜马拉雅带', G.util.clamp(pm[0], 88, w - 88), G.util.clamp(pm[1] - 18, 52, h - 22), '#fef3c7', '#92400e', 13);
        }
        pill(ctx, '世界两大火山地震带分布图', w * 0.5, 18, '#ffffff', '#1e3a8a', 13);
      }

      function render() {
        var ctx = cv.ctx, w = cv.w, h = cv.h;
        ctx.clearRect(0, 0, w, h);
        if (step === 'sea') drawSea(ctx, w, h);
        else if (step === 'drift') drawDrift(ctx, w, h);
        else if (step === 'plates') drawPlates(ctx, w, h);
        else if (step === 'move') drawMove(ctx, w, h);
        else if (step === 'quake') drawQuake(ctx, w, h);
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
        if (state.quakePlay) state.time += dt;
        if (state.playing) {
          if (step === 'sea') {
            state.seaT = Math.min(1, state.seaT + dt * 0.25);
            if (sliderEl) sliderEl.value = Math.round(state.seaT * 100);
            if (state.seaT >= 1) { state.playing = false; if (playBtnEl) playBtnEl.textContent = '▶ 重播'; }
            updateCaption();
          } else if (step === 'drift') {
            state.driftT = Math.min(1, state.driftT + dt * 0.18);
            if (sliderEl) sliderEl.value = Math.round(state.driftT * 100);
            if (state.driftT >= 1) { state.playing = false; if (playBtnEl) playBtnEl.textContent = '▶ 重播'; }
            updateCaption();
          } else if (step === 'move') {
            state.moveT = Math.min(1, state.moveT + dt * 0.25);
            if (sliderEl) sliderEl.value = Math.round(state.moveT * 100);
            if (state.moveT >= 1) { state.playing = false; if (playBtnEl) playBtnEl.textContent = '▶ 重播'; }
          }
        }
        render();
      }

      setStep(step);
      onResize();
      raf = requestAnimationFrame(loop);

      return {
        destroy: function () {
          cancelAnimationFrame(raf);
          window.removeEventListener('resize', onResize);
          cv.canvas.removeEventListener('pointerdown', onPointerDown);
        }
      };
    }
  });
})();
