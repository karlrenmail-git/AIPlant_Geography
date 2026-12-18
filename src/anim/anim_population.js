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

  var GROWTH_PTS = [
    { y: 1800, p: 10 }, { y: 1850, p: 12.6 }, { y: 1900, p: 16.5 },
    { y: 1930, p: 20 }, { y: 1960, p: 30 }, { y: 1974, p: 40 },
    { y: 1987, p: 50 }, { y: 1999, p: 60 }, { y: 2011, p: 70 }, { y: 2022, p: 80 }
  ];

  var DENSE_ZONES = [
    { lon: 114, lat: 32, rx: 28, ry: 20, name: '亚洲东部' },
    { lon: 80, lat: 22, rx: 24, ry: 18, name: '亚洲南部' },
    { lon: 8, lat: 49, rx: 24, ry: 16, name: '欧洲西部' },
    { lon: -78, lat: 40, rx: 24, ry: 16, name: '北美洲东部' }
  ];

  var SPARSE_ZONES = [
    { lon: 12, lat: 23, rx: 32, ry: 16, name: '干旱沙漠(撒哈拉)' },
    { lon: -62, lat: -4, rx: 28, ry: 16, name: '湿热雨林(亚马孙)' },
    { lon: 90, lat: 33, rx: 22, ry: 14, name: '高寒高原(青藏)' },
    { lon: 20, lat: 74, rx: 40, ry: 14, name: '严寒高纬极地' }
  ];

  var RACES = {
    yellow: {
      name: '黄种人（蒙古人种）', color: 'rgba(245,158,11,0.55)', fg: '#b45309', bg: '#fef3c7',
      desc: '主要分布在亚洲东部；美洲印第安人和北冰洋沿岸的因纽特人也属于黄种人！',
      blobs: [[110, 36, 36, 24], [105, 14, 20, 14], [-95, 22, 20, 16], [-72, -16, 16, 18]]
    },
    white: {
      name: '白种人（欧罗巴人种）', color: 'rgba(59,130,246,0.48)', fg: '#1d4ed8', bg: '#dbeafe',
      desc: '主要分布在欧洲、北美洲、大洋洲、非洲北部、亚洲西部和南部。',
      blobs: [[18, 52, 34, 20], [-100, 44, 34, 20], [18, 26, 28, 12], [50, 28, 22, 14], [136, -26, 22, 16]]
    },
    black: {
      name: '黑种人（尼格罗人种）', color: 'rgba(139,92,246,0.52)', fg: '#6d28d9', bg: '#ede9fe',
      desc: '主要分布在非洲的中部和南部，以及大洋洲西北部、美洲部分地区。',
      blobs: [[20, -6, 28, 28], [-50, -10, 16, 14]]
    }
  };

  GEO.anims.register('population', {
    title: '人口与人种',
    create: function (el, opts) {
      opts = opts || {};
      el.innerHTML = '';
      var root = G.util.el('div', 'an-pop-root');
      root.style.cssText = 'font-family:' + FONT + ';color:#1e293b;user-select:none;';
      el.appendChild(root);

      var STEPS = [
        { id: 'growth', label: '📈 人口增长' },
        { id: 'density', label: '🗺️ 人口分布' },
        { id: 'race', label: '🤝 三大人种' },
        { id: 'problems', label: '⚖️ 人口问题' }
      ];
      var step = STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'growth';

      var tabBar = G.util.el('div', 'an-pop-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);
      var tabBtns = {};
      STEPS.forEach(function (s) {
        var b = G.util.el('button', 'an-pop-tab', s.label);
        b.style.cssText = 'border:none;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';';
        b.onclick = function () { setStep(s.id); };
        tabBar.appendChild(b);
        tabBtns[s.id] = b;
      });

      var cvWrap = G.util.el('div', 'an-pop-cv');
      cvWrap.style.cssText = 'border-radius:12px;overflow:hidden;background:#f8fafc;border:1px solid #d5e6f5;';
      root.appendChild(cvWrap);
      var cv = G.util.canvas(cvWrap, 0.58, 460);

      var ctrl = G.util.el('div', 'an-pop-ctrl');
      ctrl.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:8px;padding:8px 12px;background:#f4f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrl);

      var cap = G.util.el('div', 'an-pop-cap');
      cap.style.cssText = 'margin-top:8px;padding:8px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.5;color:#334155;';
      root.appendChild(cap);

      var state = {
        yearVal: 2022,
        playing: false,
        densMode: 'dense', // 'dense' | 'sparse'
        raceKey: 'yellow',
        probMode: 'fast' // 'fast' | 'slow'
      };
      var sliderEl = null, playBtnEl = null, valEl = null;

      function btnStyle(active, color) {
        return 'border:none;border-radius:8px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';' +
          (active ? 'background:' + (color || '#2563eb') + ';color:#fff;' : 'background:#e2e8f0;color:#334155;');
      }

      function buildControls() {
        ctrl.innerHTML = '';
        sliderEl = null; playBtnEl = null; valEl = null;
        if (step === 'growth') {
          playBtnEl = G.util.el('button', '', state.playing ? '⏸ 暂停' : '▶ 播放增长');
          playBtnEl.style.cssText = btnStyle(true);
          playBtnEl.onclick = function () {
            state.playing = !state.playing;
            if (state.playing && state.yearVal >= 2022) state.yearVal = 1800;
            playBtnEl.textContent = state.playing ? '⏸ 暂停' : '▶ 播放增长';
          };
          var l = G.util.el('span', '', '年份：');
          sliderEl = G.util.el('input');
          sliderEl.type = 'range'; sliderEl.min = 1800; sliderEl.max = 2022; sliderEl.value = state.yearVal;
          sliderEl.style.cssText = 'flex:1;min-width:110px;accent-color:#ef4444;';
          valEl = G.util.el('span', '', state.yearVal + '年');
          valEl.style.cssText = 'font-weight:700;color:#dc2626;min-width:56px;';
          sliderEl.oninput = function () { state.yearVal = Number(sliderEl.value); state.playing = false; playBtnEl.textContent = '▶ 播放增长'; valEl.textContent = state.yearVal + '年'; };
          ctrl.appendChild(playBtnEl); ctrl.appendChild(l); ctrl.appendChild(sliderEl); ctrl.appendChild(valEl);
        } else if (step === 'density') {
          var b1 = G.util.el('button', '', '🔴 四大人口稠密区');
          b1.style.cssText = btnStyle(state.densMode === 'dense', '#dc2626');
          b1.onclick = function () { state.densMode = 'dense'; buildControls(); updateCaption(); render(); };
          var b2 = G.util.el('button', '', '🔵 四大人口稀疏区');
          b2.style.cssText = btnStyle(state.densMode === 'sparse', '#0284c7');
          b2.onclick = function () { state.densMode = 'sparse'; buildControls(); updateCaption(); render(); };
          ctrl.appendChild(b1); ctrl.appendChild(b2);
        } else if (step === 'race') {
          [['yellow', '黄种人'], ['white', '白种人'], ['black', '黑种人']].forEach(function (r) {
            var b = G.util.el('button', '', r[1]);
            b.style.cssText = btnStyle(state.raceKey === r[0]);
            b.onclick = function () { state.raceKey = r[0]; buildControls(); updateCaption(); render(); };
            ctrl.appendChild(b);
          });
        } else {
          var p1 = G.util.el('button', '', '📈 人口增长过快');
          p1.style.cssText = btnStyle(state.probMode === 'fast', '#ea580c');
          p1.onclick = function () { state.probMode = 'fast'; buildControls(); updateCaption(); render(); };
          var p2 = G.util.el('button', '', '👴 人口老龄化（过慢）');
          p2.style.cssText = btnStyle(state.probMode === 'slow', '#7c3aed');
          p2.onclick = function () { state.probMode = 'slow'; buildControls(); updateCaption(); render(); };
          ctrl.appendChild(p1); ctrl.appendChild(p2);
        }
      }

      function updateCaption() {
        if (step === 'growth') {
          cap.textContent = '世界人口从1800年10亿飙升到2022年80亿！人口自然增长率 = 出生率 − 死亡率（医疗和生活水平提高使死亡率大大降低）。';
        } else if (step === 'density') {
          cap.textContent = state.densMode === 'dense'
            ? '人口稠密区多位于中低纬度沿海平原（气候温暖湿润、地形平坦、交通便利）：亚洲东部和南部、欧洲西部、北美洲东部。'
            : '人口稀疏区自然条件恶劣：极端干旱的沙漠、过于湿热的雨林、终年严寒的高纬地区、空气稀薄的高原山区。';
        } else if (step === 'race') {
          cap.textContent = RACES[state.raceKey].name + '：' + RACES[state.raceKey].desc + ' 世界所有人种一律平等！';
        } else {
          cap.textContent = state.probMode === 'fast'
            ? '人口增长过快：容易造成交通拥堵、住房紧张、就业困难、资源短缺和环境污染。'
            : '人口增长过慢（负增长）：容易导致人口老龄化、劳动力短缺、国防兵源不足、社会养老负担加重！';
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
        render();
      }

      function drawGrowth(ctx, w, h) {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, w, h);
        var padL = 58, padR = 26, padT = 46, padB = 40;
        var gw = w - padL - padR, gh = h - padT - padB;

        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
        ctx.font = '13px ' + FONT; ctx.fillStyle = '#475569';
        for (var p = 0; p <= 80; p += 20) {
          var yy = padT + gh - (p / 85) * gh;
          ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + gw, yy); ctx.stroke();
          ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
          ctx.fillText(p + '亿', padL - 6, yy);
        }
        [1800, 1850, 1900, 1950, 2000, 2022].forEach(function (yr) {
          var xx = padL + ((yr - 1800) / 222) * gw;
          ctx.beginPath(); ctx.moveTo(xx, padT); ctx.lineTo(xx, padT + gh); ctx.stroke();
          ctx.textAlign = 'center'; ctx.textBaseline = 'top';
          ctx.fillText(String(yr), xx, padT + gh + 8);
        });

        function xy(yr, pop) {
          return [padL + ((yr - 1800) / 222) * gw, padT + gh - (pop / 85) * gh];
        }

        // Draw curve up to state.yearVal
        ctx.beginPath();
        var curPop = 10;
        for (var i = 0; i < GROWTH_PTS.length; i++) {
          var pt = GROWTH_PTS[i];
          if (pt.y <= state.yearVal) {
            var q = xy(pt.y, pt.p);
            if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
            curPop = pt.p;
          } else {
            var prev = GROWTH_PTS[i - 1];
            var frac = (state.yearVal - prev.y) / (pt.y - prev.y);
            curPop = G.util.lerp(prev.p, pt.p, frac);
            var qm = xy(state.yearVal, curPop);
            ctx.lineTo(qm[0], qm[1]);
            break;
          }
        }
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();

        // Milestone dots
        GROWTH_PTS.forEach(function (pt) {
          if (pt.y <= state.yearVal) {
            var q = xy(pt.y, pt.p);
            ctx.beginPath(); ctx.arc(q[0], q[1], 4.5, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff'; ctx.fill();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2; ctx.stroke();
          }
        });

        var curXY = xy(state.yearVal, curPop);
        ctx.beginPath(); ctx.arc(curXY[0], curXY[1], 7, 0, Math.PI * 2);
        ctx.fillStyle = '#ef4444'; ctx.fill();
        pill(ctx, state.yearVal + '年：约 ' + curPop.toFixed(1) + ' 亿人', G.util.clamp(curXY[0] - 50, 90, w - 90), Math.max(52, curXY[1] - 24), '#fee2e2', '#b91c1c', 13);
        pill(ctx, '世界人口增长曲线（1800年 ~ 2022年）', w * 0.5, 20, '#ffffff', '#1e3a8a', 13);
      }

      function drawDensity(ctx, w, h) {
        ctx.fillStyle = '#cfe8fc'; ctx.fillRect(0, 0, w, h);
        var fit = G.geo.fitFlat('world', { x: 8, y: 34, w: w - 16, h: h - 42 });
        G.geo.drawFlat(ctx, 'world', fit, { land: '#dce8cf', border: 'rgba(60,80,60,0.32)', borderWidth: 0.6 });

        var list = state.densMode === 'dense' ? DENSE_ZONES : SPARSE_ZONES;
        var col = state.densMode === 'dense' ? 'rgba(239,68,68,0.48)' : 'rgba(14,165,233,0.45)';
        var bg = state.densMode === 'dense' ? '#fee2e2' : '#e0f2fe';
        var fg = state.densMode === 'dense' ? '#b91c1c' : '#0369a1';
        list.forEach(function (z) {
          var p = fit.project(z.lon, z.lat);
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.ellipse(p[0], p[1], z.rx, z.ry, 0, 0, Math.PI * 2); ctx.fill();
          pill(ctx, z.name, G.util.clamp(p[0], 68, w - 68), G.util.clamp(p[1], 50, h - 22), bg, fg, 13);
        });
        pill(ctx, state.densMode === 'dense' ? '世界四大人口稠密区' : '世界四大人口稀疏区', w * 0.5, 18, '#ffffff', '#1e3a8a', 13);
      }

      function drawRace(ctx, w, h) {
        ctx.fillStyle = '#cfe8fc'; ctx.fillRect(0, 0, w, h);
        var fit = G.geo.fitFlat('world', { x: 8, y: 34, w: w - 16, h: h - 42 });
        G.geo.drawFlat(ctx, 'world', fit, { land: '#dce8cf', border: 'rgba(60,80,60,0.32)', borderWidth: 0.6 });

        var r = RACES[state.raceKey];
        r.blobs.forEach(function (b) {
          var p = fit.project(b[0], b[1]);
          ctx.fillStyle = r.color;
          ctx.beginPath(); ctx.ellipse(p[0], p[1], b[2], b[3], 0, 0, Math.PI * 2); ctx.fill();
        });
        pill(ctx, r.name + '主要分布区', w * 0.5, 18, r.bg, r.fg, 13);
        pill(ctx, '🤝 所有人种无优劣之分，一律平等！', w * 0.5, h - 20, '#ffffff', '#15803d', 13);
      }

      function drawProblems(ctx, w, h) {
        ctx.fillStyle = state.probMode === 'fast' ? '#fff7ed' : '#f5f3ff';
        ctx.fillRect(0, 0, w, h);

        var items = state.probMode === 'fast'
          ? [['🚗', '交通拥堵', '车多路挤出行难'], ['🏘️', '住房紧张', '城市居住空间拥挤'], ['💼', '就业困难', '工作岗位竞争大'], ['🌲', '资源环境压力', '水土森林消耗快']]
          : [['👴', '人口老龄化', '老年人口比例高'], ['🏭', '劳动力短缺', '工厂企业招工难'], ['🛡️', '国防兵源不足', '青壮年人数减少'], ['🏥', '养老负担重', '社会保障压力大']];

        var pad = 16, topY = 46;
        var cw = (w - pad * 3) / 2, ch = (h - topY - pad * 3 - 34) / 2;
        var stroke = state.probMode === 'fast' ? '#fb923c' : '#a78bfa';
        var titleCol = state.probMode === 'fast' ? '#c2410c' : '#6d28d9';

        items.forEach(function (it, i) {
          var col = i % 2, row = Math.floor(i / 2);
          var x = pad + col * (cw + pad), y = topY + row * (ch + pad);
          rrect(ctx, x, y, cw, ch, 14);
          ctx.fillStyle = '#ffffff'; ctx.fill();
          ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();

          ctx.font = '32px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(it[0], x + cw * 0.5, y + ch * 0.32);
          ctx.fillStyle = titleCol; ctx.font = 'bold 15px ' + FONT;
          ctx.fillText(it[1], x + cw * 0.5, y + ch * 0.62);
          ctx.fillStyle = '#475569'; ctx.font = '13px ' + FONT;
          ctx.fillText(it[2], x + cw * 0.5, y + ch * 0.82);
        });

        pill(ctx, state.probMode === 'fast' ? '⚠️ 人口增长过快带来的问题' : '⚠️ 人口增长过慢（老龄化）带来的问题', w * 0.5, 22, '#ffffff', titleCol, 14);
        pill(ctx, '✅ 对策：人口增长应与资源、环境、社会经济相协调', w * 0.5, h - 18, '#dcfce7', '#15803d', 13);
      }

      function render() {
        var ctx = cv.ctx, w = cv.w, h = cv.h;
        ctx.clearRect(0, 0, w, h);
        if (step === 'growth') drawGrowth(ctx, w, h);
        else if (step === 'density') drawDensity(ctx, w, h);
        else if (step === 'race') drawRace(ctx, w, h);
        else drawProblems(ctx, w, h);
      }

      function onResize() {
        var w = cvWrap.clientWidth || 600;
        var aspect = w < 500 ? 0.85 : 0.56;
        var h = Math.max(280, Math.min(w * aspect, 460));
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
        if (state.playing && step === 'growth') {
          state.yearVal = Math.min(2022, state.yearVal + dt * 50);
          if (sliderEl) sliderEl.value = Math.round(state.yearVal);
          if (valEl) valEl.textContent = Math.round(state.yearVal) + '年';
          if (state.yearVal >= 2022) { state.yearVal = 2022; state.playing = false; if (playBtnEl) playBtnEl.textContent = '▶ 重播'; }
          render();
        }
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
