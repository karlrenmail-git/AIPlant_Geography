(function () {
  var G = window.GEO = window.GEO || {};
  var U = G.util;

  var STEPS = [
    { id: 'position', label: '极点俯视辨方向' },
    { id: 'nature', label: '冰雪与极昼极夜' },
    { id: 'station', label: '我国极地考察站' }
  ];

  var STATIONS = [
    { name: '长城站 (1985)', lat: -62.2, lon: -58.9, pole: 'S', note: '我国首个南极考察站，位于南极圈外，无极昼极夜！' },
    { name: '中山站 (1989)', lat: -69.4, lon: 76.4, pole: 'S', note: '位于南极圈内，有极昼极夜现象。' },
    { name: '昆仑站 (2009)', lat: -80.4, lon: 77.1, pole: 'S', note: '建在南极冰盖最高点冰穹A附近，海拔超4000米！' },
    { name: '泰山站 (2014)', lat: -73.9, lon: 77.0, pole: 'S', note: '形似“红灯笼”，是中山站与昆仑站之间的中继站。' },
    { name: '秦岭站 (2024)', lat: -74.9, lon: 163.7, pole: 'S', note: '我国第五个南极考察站，位于罗斯海恩克斯堡岛！' },
    { name: '黄河站 (2004)', lat: 78.9, lon: 11.9, pole: 'N', note: '我国首个北极考察站，位于挪威斯瓦尔巴群岛。' }
  ];

  G.anims.register('polar', {
    title: '极地地区',
    create: function (el, opts) {
      el.innerHTML = '';
      var step = (opts && opts.step) || 'position';
      if (!STEPS.some(function (s) { return s.id === step; })) step = 'position';
      var pole = 'S'; // 'S' South Pole, 'N' North Pole
      var month = 12; // 1..12 for polar day/night
      var selStation = 0;
      var t = 0, raf = 0;

      var wrap = U.el('div', '');
      wrap.style.cssText = 'background:#f0f9ff;border-radius:14px;padding:10px;font-family:"PingFang SC","Microsoft YaHei",sans-serif;';
      el.appendChild(wrap);

      var bar = U.el('div', '');
      bar.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;';
      wrap.appendChild(bar);

      var stage = U.el('div', '');
      stage.style.cssText = 'border-radius:12px;overflow:hidden;border:1.5px solid #bae6fd;background:#0b1a3a;';
      wrap.appendChild(stage);

      var ctrl = U.el('div', '');
      ctrl.style.cssText = 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:8px;font-size:13px;';
      wrap.appendChild(ctrl);

      var cap = U.el('div', '');
      cap.style.cssText = 'margin-top:6px;padding:8px 12px;border-radius:10px;background:#e0f2fe;color:#0c4a6e;font-size:14px;font-weight:600;line-height:1.5;';
      wrap.appendChild(cap);

      var cObj = U.canvas(stage, 0.58, 430);

      function buildBar() {
        bar.innerHTML = '';
        STEPS.forEach(function (s) {
          var b = U.el('button', '', s.label);
          b.style.cssText = 'border:none;padding:6px 12px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;' +
            (s.id === step ? 'background:#0284c7;color:#fff;' : 'background:#e2e8f0;color:#334155;');
          b.onclick = function () { step = s.id; buildBar(); buildCtrl(); };
          bar.appendChild(b);
        });
      }

      function buildCtrl() {
        ctrl.innerHTML = '';
        if (step === 'position') {
          [['S', '🐧 俯视南极（南极洲）'], ['N', '🐻‍❄️ 俯视北极（北冰洋）']].forEach(function (p) {
            var b = U.el('button', '', p[1]);
            b.style.cssText = 'padding:6px 12px;border-radius:8px;border:none;cursor:pointer;font-weight:700;font-size:13px;' +
              (pole === p[0] ? 'background:#0284c7;color:#fff;' : 'background:#e2e8f0;color:#334155;');
            b.onclick = function () { pole = p[0]; buildCtrl(); };
            ctrl.appendChild(b);
          });
        } else if (step === 'nature') {
          var lbl = U.el('span', '', '📅 选择月份：<strong>' + month + ' 月</strong>');
          var sl = document.createElement('input');
          sl.type = 'range'; sl.min = 1; sl.max = 12; sl.value = month;
          sl.style.width = '180px';
          sl.oninput = function () { month = +sl.value; lbl.innerHTML = '📅 选择月份：<strong>' + month + ' 月</strong>'; };
          ctrl.appendChild(lbl); ctrl.appendChild(sl);
          var pBtn = U.el('button', '', pole === 'S' ? '切换看北极' : '切换看南极');
          pBtn.style.cssText = 'padding:5px 10px;border-radius:8px;border:1.5px solid #0284c7;background:#fff;color:#0284c7;cursor:pointer;font-weight:700;';
          pBtn.onclick = function () { pole = pole === 'S' ? 'N' : 'S'; buildCtrl(); };
          ctrl.appendChild(pBtn);
        } else if (step === 'station') {
          STATIONS.forEach(function (st, i) {
            var b = U.el('button', '', st.name.split(' ')[0]);
            b.style.cssText = 'padding:5px 10px;border-radius:8px;border:none;cursor:pointer;font-weight:700;font-size:12px;' +
              (i === selStation ? 'background:#dc2626;color:#fff;' : 'background:#e2e8f0;color:#334155;');
            b.onclick = function () { selStation = i; pole = st.pole; buildCtrl(); };
            ctrl.appendChild(b);
          });
        }
      }

      function draw() {
        var ctx = cObj.ctx, w = cObj.w, h = cObj.h;
        ctx.fillStyle = '#0b1a3a'; ctx.fillRect(0, 0, w, h);

        var r = Math.min(w * 0.34, h * 0.41);
        var cx = w * 0.38, cy = h * 0.5;
        var lat0 = pole === 'S' ? -90 : 90;
        var lon0 = pole === 'S' ? 0 : 0;

        // Sun declination for nature step
        var sunLat = -23.4 * Math.cos(((month - 12) / 12) * Math.PI * 2);
        var shade = step === 'nature' ? { sunLon: (t * 0.8) % 360 - 180, sunLat: sunLat } : null;

        G.geo.drawGlobe(ctx, cx, cy, r, {
          lon0: lon0, lat0: lat0,
          ocean: '#1d4ed8', oceanLight: '#3b82f6',
          land: pole === 'S' ? '#e2e8f0' : '#86efac',
          highlight: { ATA: '#f1f5f9' },
          graticule: 30, equator: false, shade: shade
        });

        // Polar circle (66.5°)
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
        var pr = r * Math.cos(66.5 * Math.PI / 180);
        ctx.beginPath(); ctx.arc(cx, cy, pr, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        // Pole center dot
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
        ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
        var pLbl = pole === 'S' ? '南极点 (90°S)' : '北极点 (90°N)';
        ctx.strokeText(pLbl, cx, cy - 10); ctx.fillText(pLbl, cx, cy - 10);

        // Rotation direction arrow (North = CCW, South = CW)
        var dir = pole === 'S' ? 1 : -1;
        var ang0 = (t * 0.015 * dir) % (Math.PI * 2);
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, r + 14, ang0, ang0 + dir * 1.1, dir < 0); ctx.stroke();
        var ax = cx + Math.cos(ang0 + dir * 1.1) * (r + 14), ay = cy + Math.sin(ang0 + dir * 1.1) * (r + 14);
        ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(ax, ay, 5, 0, Math.PI * 2); ctx.fill();

        // Stations markers
        if (step === 'station') {
          STATIONS.forEach(function (st, i) {
            if (st.pole !== pole) return;
            var p = G.geo.orthographic(st.lon, st.lat, lon0, lat0);
            if (!p.visible) return;
            var sx = cx + p.x * r, sy = cy + p.y * r;
            var isSel = i === selStation;
            ctx.fillStyle = isSel ? '#ef4444' : '#f59e0b';
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(sx, sy, isSel ? 7 : 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = isSel ? '#fef08a' : '#fff';
            ctx.font = (isSel ? 'bold 13px' : '11px') + ' sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(st.name.split(' ')[0], sx + 9, sy + 4);
          });
        }

        // Right side info panel
        var rx = w * 0.72, rw = w * 0.25;
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(rx - 10, 22, rw + 14, h - 44);
        ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.font = 'bold 15px sans-serif';

        if (step === 'position') {
          ctx.fillText(pole === 'S' ? '🐧 南极地区' : '🐻‍❄️ 北极地区', rx, 52);
          ctx.font = '13px sans-serif'; ctx.fillStyle = '#cbd5e1';
          var lines = pole === 'S'
            ? ['中心：南极洲（陆地）', '周围：三大洋环绕', '自转方向：顺时针', '方向秘诀：', '站在南极点，', '四周全都是北方！']
            : ['中心：北冰洋（海洋）', '周围：亚欧北美三洲', '自转方向：逆时针', '方向秘诀：', '站在北极点，', '四周全都是南方！'];
          lines.forEach(function (ln, i) { ctx.fillText(ln, rx, 84 + i * 26); });
          cap.textContent = pole === 'S'
            ? '🧭 从南极上空俯视：地球顺时针自转，站在南极点上前后左右全都是正北方向！'
            : '🧭 从北极上空俯视：地球逆时针自转，站在北极点上前后左右全都是正南方向！';
        } else if (step === 'nature') {
          var isDay = (pole === 'S' && (month >= 10 || month <= 3)) || (pole === 'N' && (month >= 4 && month <= 9));
          ctx.fillText(isDay ? '☀️ 极昼（暖季）' : '🌙 极夜（寒季）', rx, 52);
          ctx.font = '13px sans-serif'; ctx.fillStyle = '#cbd5e1';
          var nl = pole === 'S'
            ? ['平均海拔最高的大洲', '特点：酷寒、干燥、烈风', '称呼：冰雪高原、风库', '代表动物：企鹅', '最佳科考：11月-次年3月']
            : ['主要是北冰洋浮冰', '气温比南极稍高', '代表动物：北极熊', '原住民：因纽特人', '最佳科考：6月-8月'];
          nl.forEach(function (ln, i) { ctx.fillText(ln, rx, 84 + i * 26); });
          cap.textContent = '❄️ ' + month + ' 月：' + (pole === 'S' ? '南极' : '北极') + '正处于' + (isDay ? '极昼暖季，阳光斜射、适合科学考察！' : '极夜严寒期，太阳全天不升起。');
        } else {
          var cur = STATIONS[selStation];
          ctx.fillText('🚩 ' + cur.name, rx, 52);
          ctx.font = '13px sans-serif'; ctx.fillStyle = '#cbd5e1';
          ctx.fillText('纬度：' + Math.abs(cur.lat) + (cur.lat < 0 ? '°S' : '°N'), rx, 84);
          ctx.fillText('经度：' + Math.abs(cur.lon) + (cur.lon < 0 ? '°W' : '°E'), rx, 110);
          ctx.fillStyle = '#fde047';
          ctx.fillText('黄色虚线 = ' + (pole === 'S' ? '南极圈' : '北极圈'), rx, 144);
          cap.textContent = '🔬 ' + cur.name + '：' + cur.note + '（南极科学考察遵守《南极条约》，和平利用、保护环境）';
        }

        t++;
        raf = requestAnimationFrame(draw);
      }

      function onResize() { cObj.resize(); }
      window.addEventListener('resize', onResize);
      buildBar(); buildCtrl(); draw();

      return {
        destroy: function () {
          cancelAnimationFrame(raf);
          window.removeEventListener('resize', onResize);
        }
      };
    }
  });
})();
