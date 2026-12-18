(function () {
  var G = window.GEO;
  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawPill(ctx, text, x, y, bg, fg, size, align) {
    ctx.save();
    ctx.font = 'bold ' + (size || 13) + 'px ' + FONT;
    var tw = ctx.measureText(text).width;
    var padX = 10, h = (size || 13) + 10, w = tw + padX * 2;
    var rx = align === 'left' ? x : (align === 'right' ? x - w : x - w / 2);
    var ry = y - h / 2;
    roundRect(ctx, rx, ry, w, h, h / 2);
    ctx.fillStyle = bg; ctx.fill();
    ctx.fillStyle = fg || '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, rx + w / 2, y + 0.5);
    ctx.restore();
  }

  function fmtHour(h) {
    h = ((h % 24) + 24) % 24;
    var hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
  }

  function zoneName(z) {
    if (z === 0) return '零时区';
    var cn = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
    var az = Math.min(12, Math.abs(z));
    return (z > 0 ? '东' : '西') + cn[az] + '区';
  }

  var CITIES = [
    { name: '纽约', flag: '🇺🇸', lon: -74, lat: 41, utc: -5, col: '#8b5cf6' },
    { name: '伦敦', flag: '🇬🇧', lon: 0, lat: 51, utc: 0, col: '#3b82f6' },
    { name: '北京', flag: '🇨🇳', lon: 116, lat: 40, utc: 8, col: '#ef4444' },
    { name: '东京', flag: '🇯🇵', lon: 139, lat: 36, utc: 9, col: '#ec4899' },
    { name: '悉尼', flag: '🇦🇺', lon: 151, lat: -34, utc: 10, col: '#10b981' }
  ];

  G.anims.register('timezone', {
    title: '时间与时区（拓展）',
    create: function (el, opts) {
      opts = opts || {};
      var STEPS = [
        { id: 'local', label: '🌐 经度与地方时' },
        { id: 'zones', label: '🕒 世界24时区' }
      ];
      var curStep = 'local';
      for (var i = 0; i < STEPS.length; i++) {
        if (STEPS[i].id === opts.step) curStep = opts.step;
      }

      el.innerHTML = '';
      var style = document.createElement('style');
      style.textContent =
        '.an-tz-wrap{font-family:' + FONT + ';color:#1e293b;user-select:none;}' +
        '.an-tz-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;}' +
        '.an-tz-tab{border:none;border-radius:999px;padding:6px 13px;font-size:13px;font-weight:700;cursor:pointer;background:#e2e8f0;color:#334155;transition:all .15s;font-family:inherit;}' +
        '.an-tz-tab.active{background:#7c3aed;color:#fff;box-shadow:0 2px 8px rgba(124,58,237,.35);}' +
        '.an-tz-stage{border-radius:14px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,.15);background:#0f172a;cursor:pointer;}' +
        '.an-tz-cap{margin-top:8px;padding:8px 12px;border-radius:10px;background:#f5f3ff;border:1px solid #ddd6fe;font-size:13.5px;line-height:1.45;color:#4c1d95;font-weight:600;}' +
        '.an-tz-ctrl{margin-top:8px;padding:8px 12px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:13px;}' +
        '.an-tz-btn{border:none;border-radius:8px;padding:6px 11px;font-size:13px;font-weight:700;cursor:pointer;background:#7c3aed;color:#fff;font-family:inherit;}' +
        '.an-tz-btn.sec{background:#e2e8f0;color:#334155;}' +
        '.an-tz-btn.sec.on{background:#f59e0b;color:#fff;}' +
        '.an-tz-slider{flex:1;min-width:110px;accent-color:#7c3aed;cursor:pointer;}';
      el.appendChild(style);

      var wrap = G.util.el('div', 'an-tz-wrap');
      var tabsEl = G.util.el('div', 'an-tz-tabs');
      var stageEl = G.util.el('div', 'an-tz-stage');
      var capEl = G.util.el('div', 'an-tz-cap');
      var ctrlEl = G.util.el('div', 'an-tz-ctrl');
      wrap.appendChild(tabsEl);
      wrap.appendChild(stageEl);
      wrap.appendChild(capEl);
      wrap.appendChild(ctrlEl);
      el.appendChild(wrap);

      var cv = G.util.canvas(stageEl, 0.56, 460);
      function doResize() {
        var w = stageEl.clientWidth || 600;
        var aspect = w < 480 ? 0.82 : 0.56;
        var h = Math.min(Math.max(w * aspect, 290), 460);
        var d = window.devicePixelRatio || 1;
        cv.canvas.style.height = h + 'px';
        cv.canvas.width = Math.round(w * d);
        cv.canvas.height = Math.round(h * d);
        cv.ctx.setTransform(d, 0, 0, d, 0, 0);
        cv.w = w; cv.h = h;
      }
      doResize();

      var state = {
        utcHour: 4.0, // UTC 04:00 => Beijing 12:00
        selLon: 120,  // East 8
        playing: false,
        selCityIdx: 2 // Beijing
      };

      var tabBtns = {};
      STEPS.forEach(function (s) {
        var b = G.util.el('button', 'an-tz-tab', s.label);
        b.onclick = function () { setStep(s.id); };
        tabsEl.appendChild(b);
        tabBtns[s.id] = b;
      });

      var uiRefs = {};
      function buildControls() {
        ctrlEl.innerHTML = '';
        uiRefs = {};
        var playBtn = G.util.el('button', 'an-tz-btn', state.playing ? '⏸ 暂停' : '▶ 时间流动');
        playBtn.onclick = function () {
          state.playing = !state.playing;
          playBtn.textContent = state.playing ? '⏸ 暂停' : '▶ 时间流动';
        };
        ctrlEl.appendChild(playBtn);

        var bjH = (state.utcHour + 8) % 24;
        var tLbl = G.util.el('span', '', '北京时间：' + fmtHour(bjH));
        tLbl.style.fontWeight = '700'; tLbl.style.minWidth = '106px';
        var tSl = document.createElement('input');
        tSl.type = 'range'; tSl.min = 0; tSl.max = 24; tSl.step = 0.25; tSl.value = bjH;
        tSl.className = 'an-tz-slider';
        tSl.oninput = function () {
          var v = parseFloat(tSl.value);
          state.utcHour = (v - 8 + 24) % 24;
          state.playing = false;
          playBtn.textContent = '▶ 时间流动';
          tLbl.textContent = '北京时间：' + fmtHour(v);
          updateCaption();
        };
        ctrlEl.appendChild(tLbl);
        ctrlEl.appendChild(tSl);
        uiRefs.tSl = tSl; uiRefs.tLbl = tLbl;

        if (curStep === 'local') {
          var lLbl = G.util.el('span', '', '探针经度：' + Math.abs(state.selLon) + '°' + (state.selLon > 0 ? 'E' : (state.selLon < 0 ? 'W' : '')));
          lLbl.style.fontWeight = '700';
          var lSl = document.createElement('input');
          lSl.type = 'range'; lSl.min = -180; lSl.max = 180; lSl.step = 15; lSl.value = state.selLon;
          lSl.className = 'an-tz-slider';
          lSl.oninput = function () {
            state.selLon = parseFloat(lSl.value);
            lLbl.textContent = '探针经度：' + Math.abs(state.selLon) + '°' + (state.selLon > 0 ? 'E' : (state.selLon < 0 ? 'W' : ''));
            updateCaption();
          };
          ctrlEl.appendChild(lLbl);
          ctrlEl.appendChild(lSl);
          uiRefs.lSl = lSl; uiRefs.lLbl = lLbl;
        } else {
          var cBtns = [];
          CITIES.forEach(function (c, idx) {
            var b = G.util.el('button', 'an-tz-btn sec' + (state.selCityIdx === idx ? ' on' : ''), c.flag + ' ' + c.name);
            b.onclick = function () {
              state.selCityIdx = idx;
              cBtns.forEach(function (x, j) { x.className = 'an-tz-btn sec' + (j === idx ? ' on' : ''); });
              updateCaption();
            };
            cBtns.push(b);
            ctrlEl.appendChild(b);
          });
        }
      }

      function updateCaption() {
        if (curStep === 'local') {
          var diffH = state.selLon / 15;
          var locH = (state.utcHour + diffH + 24) % 24;
          var lonStr = state.selLon === 0 ? '0°' : (Math.abs(state.selLon) + '°' + (state.selLon > 0 ? 'E' : 'W'));
          var sign = diffH >= 0 ? ('+' + diffH.toFixed(0)) : diffH.toFixed(0);
          capEl.textContent = '🌐 经度每差 15°，时间差 1 小时（东加西减）！' + lonStr + ' 比 0°经线 ' + sign + ' 小时：当地 ' + fmtHour(locH) + '（0°伦敦 ' + fmtHour(state.utcHour) + '）。';
        } else {
          var c = CITIES[state.selCityIdx];
          var cH = (state.utcHour + c.utc + 24) % 24;
          var bjH = (state.utcHour + 8) % 24;
          var d = c.utc - 8;
          var cmp = d === 0 ? '就是北京时间（东八区）' : (d > 0 ? ('比北京早 ' + d + ' 小时') : ('比北京晚 ' + Math.abs(d) + ' 小时'));
          capEl.textContent = '🕒 全球共划 24 个时区。' + c.flag + ' ' + c.name + '（' + zoneName(c.utc) + '）当前 ' + fmtHour(cH) + '，' + cmp + '（北京 ' + fmtHour(bjH) + '）。';
        }
      }

      function setStep(id) {
        curStep = id;
        STEPS.forEach(function (s) {
          tabBtns[s.id].className = 'an-tz-tab' + (s.id === id ? ' active' : '');
        });
        buildControls();
        updateCaption();
      }
      setStep(curStep);

      function getMapFit() {
        var w = cv.w, h = cv.h;
        return G.geo.fitFlat('world', { x: 10, y: 36, w: w - 20, h: h - 76 });
      }

      function onDown(e) {
        var rect = cv.canvas.getBoundingClientRect();
        var px = e.clientX - rect.left, py = e.clientY - rect.top;
        var fit = getMapFit();
        if (curStep === 'local') {
          var ll = fit.invert(px, py);
          if (ll && !isNaN(ll[0])) {
            var snapped = Math.round(G.util.clamp(ll[0], -180, 180) / 15) * 15;
            state.selLon = snapped;
            if (uiRefs.lSl) uiRefs.lSl.value = snapped;
            if (uiRefs.lLbl) uiRefs.lLbl.textContent = '探针经度：' + Math.abs(snapped) + '°' + (snapped > 0 ? 'E' : (snapped < 0 ? 'W' : ''));
            updateCaption();
          }
        } else {
          // Check city click
          var best = -1, bestD = 42;
          for (var i = 0; i < CITIES.length; i++) {
            var pt = fit.project(CITIES[i].lon, CITIES[i].lat);
            var d = Math.hypot(px - pt[0], py - pt[1]);
            if (d < bestD) { bestD = d; best = i; }
          }
          if (best >= 0) {
            state.selCityIdx = best;
            buildControls();
            updateCaption();
          }
        }
      }
      cv.canvas.addEventListener('pointerdown', onDown);

      function drawMapBase(ctx, w, h, fit) {
        // Sky/ocean backdrop
        var og = ctx.createLinearGradient(0, 0, 0, h);
        og.addColorStop(0, '#dbeafe');
        og.addColorStop(1, '#bfdbfe');
        ctx.fillStyle = og;
        ctx.fillRect(0, 0, w, h);

        // Draw 24 time-zone vertical strips (15 deg each)
        var yTop = 36, yBot = h - 40;
        for (var z = -12; z <= 11; z++) {
          var l0 = Math.max(-180, z * 15 - 7.5);
          var l1 = Math.min(180, z * 15 + 7.5);
          var p0 = fit.project(l0, 0), p1 = fit.project(l1, 0);
          var x0 = p0[0], x1 = p1[0];
          // Check if this zone is night
          var locH = (state.utcHour + z + 24) % 24;
          var isNight = locH < 6 || locH >= 18;
          if (curStep === 'zones' && z === 8) {
            ctx.fillStyle = 'rgba(251,191,36,0.38)';
          } else {
            ctx.fillStyle = isNight
              ? (z % 2 === 0 ? 'rgba(15,23,42,0.34)' : 'rgba(15,23,42,0.26)')
              : (z % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.10)');
          }
          ctx.fillRect(x0, yTop, x1 - x0, yBot - yTop);
        }

        // Draw world continents
        G.geo.drawFlat(ctx, 'world', fit, {
          land: '#86efac',
          highlight: { CHN: '#fbbf24' },
          border: 'rgba(30,41,59,0.35)',
          borderWidth: 0.6
        });

        // Draw 15-deg meridian lines every 30 deg (or 15 deg on wide)
        var stepLon = w < 520 ? 60 : 30;
        ctx.strokeStyle = 'rgba(30,41,59,0.22)'; ctx.lineWidth = 1;
        ctx.font = 'bold 11.5px ' + FONT; ctx.fillStyle = '#334155'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        for (var lon = -180; lon <= 180; lon += stepLon) {
          var pt = fit.project(lon, 0);
          ctx.beginPath(); ctx.moveTo(pt[0], yTop); ctx.lineTo(pt[0], yBot); ctx.stroke();
          var tag = lon === 0 ? '0°' : (Math.abs(lon) === 180 ? '180°' : (Math.abs(lon) + (lon > 0 ? 'E' : 'W')));
          ctx.fillText(tag, pt[0], yBot + 4);
        }
      }

      function render() {
        var ctx = cv.ctx, w = cv.w, h = cv.h;
        var fit = getMapFit();
        drawMapBase(ctx, w, h, fit);

        var yTop = 36, yBot = h - 40;
        // 0 deg prime meridian highlight
        var p0 = fit.project(0, 0);
        ctx.save();
        ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(p0[0], yTop); ctx.lineTo(p0[0], yBot); ctx.stroke();
        ctx.restore();

        if (curStep === 'local') {
          // Selected longitude vertical probe
          var ps = fit.project(state.selLon, 0);
          ctx.save();
          ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(ps[0], yTop); ctx.lineTo(ps[0], yBot); ctx.stroke();
          ctx.restore();

          // Probe badge
          var diffH = Math.round(state.selLon / 15);
          var locH = (state.utcHour + diffH + 24) % 24;
          var isDay = locH >= 6 && locH < 18;
          var lonStr = state.selLon === 0 ? '0°' : (Math.abs(state.selLon) + '°' + (state.selLon > 0 ? 'E' : 'W'));
          var bx = G.util.clamp(ps[0], 86, w - 86);
          drawPill(ctx, (isDay ? '☀️ ' : '🌙 ') + lonStr + ' · ' + fmtHour(locH), bx, yTop + 26, '#dc2626', '#fff', 13);

          // 0 deg reference badge
          var bx0 = G.util.clamp(p0[0], 70, w - 70);
          drawPill(ctx, '0°伦敦 ' + fmtHour(state.utcHour), bx0, yBot - 18, 'rgba(37,99,235,0.9)', '#fff', 12);

          // Top formula bar
          drawPill(ctx, '💡 点击地图或拖滑块 · 经度每15°差1小时（东早西晚）', w * 0.5, 18, 'rgba(15,23,42,0.85)', '#fde047', 12.5);
        } else {
          // 5 global cities
          CITIES.forEach(function (c, idx) {
            var pt = fit.project(c.lon, c.lat);
            var cH = (state.utcHour + c.utc + 24) % 24;
            var isDay = cH >= 6 && cH < 18;
            var sel = idx === state.selCityIdx;
            ctx.fillStyle = c.col;
            ctx.beginPath(); ctx.arc(pt[0], pt[1], sel ? 8 : 5.5, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();

            // Stagger label y so they never overlap even on narrow screens
            var offY = idx === 0 ? (w < 500 ? 18 : -18) : (idx === 2 ? -22 : (idx === 3 ? 20 : (idx === 4 ? 18 : -18)));
            var offX = idx === 2 ? -18 : (idx === 3 ? 20 : 0);
            var lx = G.util.clamp(pt[0] + offX, 56, w - 56);
            drawPill(ctx, c.name + ' ' + (isDay ? '☀️' : '🌙') + fmtHour(cH), lx, pt[1] + offY, sel ? '#0f172a' : c.col, sel ? '#fde047' : '#fff', sel ? (w < 500 ? 12 : 13) : 11.5);
          });
          var titleTxt = w < 500 ? '🕒 全球24时区（深色=夜 · 黄=东八区）' : '🕒 全球24个时区（深色=黑夜，浅色=白天，黄色带=北京东八区）';
          drawPill(ctx, titleTxt, w * 0.5, 18, 'rgba(15,23,42,0.85)', '#fff', 12);
        }
      }

      var lastT = performance.now(), rafId = 0;
      function loop(now) {
        var dt = Math.min((now - lastT) / 1000, 0.05);
        lastT = now;
        if (state.playing) {
          state.utcHour = (state.utcHour + dt * 1.8) % 24;
          var bjH = (state.utcHour + 8) % 24;
          if (uiRefs.tSl) uiRefs.tSl.value = bjH.toFixed(2);
          if (uiRefs.tLbl) uiRefs.tLbl.textContent = '北京时间：' + fmtHour(bjH);
          updateCaption();
        }
        render();
        rafId = requestAnimationFrame(loop);
      }
      rafId = requestAnimationFrame(loop);

      window.addEventListener('resize', doResize);
      return {
        destroy: function () {
          cancelAnimationFrame(rafId);
          window.removeEventListener('resize', doResize);
          cv.canvas.removeEventListener('pointerdown', onDown);
          el.innerHTML = '';
        }
      };
    }
  });
})();
