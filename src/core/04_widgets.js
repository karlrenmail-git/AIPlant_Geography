(function () {
  var G = window.GEO = window.GEO || {};
  var W = G.widgets = {};

  // ---- 1. Chart Renderer (climate / bar / line) ----
  W.renderChart = function (el, spec) {
    el.innerHTML = '';
    var wrap = G.util.el('div', 'geo-chart-wrap');
    el.appendChild(wrap);
    if (spec.title) wrap.appendChild(G.util.el('div', 'geo-chart-title', G.util.esc(spec.title)));
    var cObj = G.util.canvas(wrap, 0.46, 260);
    var ctx = cObj.ctx, w = cObj.w, h = cObj.h;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    if (spec.type === 'climate') {
      var temp = spec.temp || [], rain = spec.rain || [];
      var pad = { l: 46, r: 48, t: 22, b: 30 };
      var pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
      var tMin = Math.min(-10, Math.floor((Math.min.apply(0, temp) - 5) / 10) * 10);
      var tMax = Math.max(30, Math.ceil((Math.max.apply(0, temp) + 5) / 10) * 10);
      var rMax = Math.max(200, Math.ceil((Math.max.apply(0, rain) + 20) / 100) * 100);

      // grid & axes
      ctx.strokeStyle = '#e6eef8'; ctx.lineWidth = 1;
      for (var g = 0; g <= 4; g++) {
        var gy = pad.t + ph * g / 4;
        ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(w - pad.r, gy); ctx.stroke();
        var tv = Math.round(tMax - (tMax - tMin) * g / 4);
        var rv = Math.round(rMax - rMax * g / 4);
        ctx.fillStyle = '#d94848'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right';
        ctx.fillText(tv + '℃', pad.l - 5, gy + 4);
        ctx.fillStyle = '#2b7de9'; ctx.textAlign = 'left';
        ctx.fillText(rv + 'mm', w - pad.r + 5, gy + 4);
      }
      // 0°C reference line
      if (tMin < 0 && tMax > 0) {
        var y0 = pad.t + (tMax - 0) / (tMax - tMin) * ph;
        ctx.strokeStyle = 'rgba(217,72,72,0.35)'; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(pad.l, y0); ctx.lineTo(w - pad.r, y0); ctx.stroke();
        ctx.setLineDash([]);
      }
      // rain bars
      var step = pw / 12;
      for (var i = 0; i < 12; i++) {
        var rv2 = Math.max(0, rain[i] || 0);
        var bh = (rv2 / rMax) * ph;
        var bx = pad.l + i * step + step * 0.18;
        ctx.fillStyle = '#5aa9ff';
        ctx.fillRect(bx, pad.t + ph - bh, step * 0.64, bh);
        ctx.fillStyle = '#55657a'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText((i + 1) + '月', pad.l + (i + 0.5) * step, h - 10);
      }
      // temp line
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.5; ctx.beginPath();
      for (var j = 0; j < 12; j++) {
        var tx = pad.l + (j + 0.5) * step;
        var ty = pad.t + (tMax - (temp[j] || 0)) / (tMax - tMin) * ph;
        if (j === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
      }
      ctx.stroke();
      for (var j2 = 0; j2 < 12; j2++) {
        var tx2 = pad.l + (j2 + 0.5) * step;
        var ty2 = pad.t + (tMax - (temp[j2] || 0)) / (tMax - tMin) * ph;
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(tx2, ty2, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      // legend
      ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
      ctx.fillStyle = '#ef4444'; ctx.fillText('● 气温(℃)', pad.l + 4, 14);
      ctx.fillStyle = '#2b7de9'; ctx.fillText('■ 降水量(mm)', pad.l + 78, 14);
    } else {
      // bar or line chart
      var labels = spec.labels || [], vals = spec.values || [];
      var pad2 = { l: 48, r: 20, t: 22, b: 32 };
      var pw2 = w - pad2.l - pad2.r, ph2 = h - pad2.t - pad2.b;
      var vMin = Math.min(0, Math.min.apply(0, vals));
      var vMax = Math.max(10, Math.max.apply(0, vals) * 1.15);
      ctx.strokeStyle = '#e6eef8'; ctx.lineWidth = 1;
      for (var k = 0; k <= 4; k++) {
        var gy2 = pad2.t + ph2 * k / 4;
        ctx.beginPath(); ctx.moveTo(pad2.l, gy2); ctx.lineTo(w - pad2.r, gy2); ctx.stroke();
        var vv = Math.round(vMax - (vMax - vMin) * k / 4);
        ctx.fillStyle = '#64748b'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right';
        ctx.fillText(vv, pad2.l - 5, gy2 + 4);
      }
      if (spec.unit) {
        ctx.fillStyle = '#64748b'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText('单位：' + spec.unit, pad2.l, 14);
      }
      var n = Math.max(1, labels.length), st = pw2 / n;
      if (spec.type === 'line') {
        ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2.5; ctx.beginPath();
        for (var m = 0; m < n; m++) {
          var lx = pad2.l + (m + 0.5) * st;
          var ly = pad2.t + (vMax - (vals[m] || 0)) / (vMax - vMin) * ph2;
          if (m === 0) ctx.moveTo(lx, ly); else ctx.lineTo(lx, ly);
        }
        ctx.stroke();
      }
      for (var m2 = 0; m2 < n; m2++) {
        var cx2 = pad2.l + (m2 + 0.5) * st;
        var cy2 = pad2.t + (vMax - (vals[m2] || 0)) / (vMax - vMin) * ph2;
        if (spec.type !== 'line') {
          var bw = Math.min(40, st * 0.6);
          ctx.fillStyle = '#3b82f6';
          ctx.fillRect(cx2 - bw / 2, cy2, bw, pad2.t + ph2 - cy2);
        } else {
          ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(cx2, cy2, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = '#334155'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(String(labels[m2]).slice(0, 6), cx2, h - 10);
      }
    }
  };

  // ---- 2. Static showMap Renderer ----
  W.renderShowMap = function (el, spec) {
    el.innerHTML = '';
    var wrap = G.util.el('div', 'geo-map-wrap');
    el.appendChild(wrap);
    var cObj = G.util.canvas(wrap, 0.56, 300);
    var ctx = cObj.ctx, w = cObj.w, h = cObj.h;
    var kind = spec.map || 'world';
    var fit = G.geo.fitFlat(kind, { x: 10, y: 10, w: w - 20, h: h - 20 }, spec.view);
    ctx.fillStyle = '#d7eeff'; ctx.fillRect(0, 0, w, h);
    var hl = {};
    (spec.highlight || []).forEach(function (id) { hl[id] = '#ff6b6b'; });
    G.geo.drawFlat(ctx, kind, fit, { highlight: hl, land: '#b8e09a', border: 'rgba(50,70,50,0.45)' });
    (spec.points || []).forEach(function (pt) {
      var p = fit.project(pt.lonlat[0], pt.lonlat[1]);
      ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (pt.label) {
        ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.textAlign = 'left'; ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
        ctx.strokeText(pt.label, p[0] + 9, p[1] + 5);
        ctx.fillText(pt.label, p[0] + 9, p[1] + 5);
      }
    });
  };

  // ---- 3. Point-in-polygon helper for interactive map ----
  function pointInRing(lon, lat, ring) {
    var inside = false;
    for (var i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      var xi = ring[i], yi = ring[i + 1], xj = ring[j], yj = ring[j + 1];
      if (((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / (yj - yi + 1e-12) + xi)) inside = !inside;
    }
    return inside;
  }
  function hitFeature(kind, lon, lat) {
    var feats = kind === 'china' ? G.mapData.china : G.mapData.world;
    for (var f = 0; f < feats.length; f++) {
      var ft = feats[f];
      for (var k = 0; k < ft.rings.length; k++) {
        if (pointInRing(lon, lat, ft.rings[k])) return ft;
      }
    }
    // fallback: nearest small feature center within 1.5 deg (helps clicking HK/Macau/Singapore/small islands)
    var best = null, bd = 1.6;
    for (var f2 = 0; f2 < feats.length; f2++) {
      var c = feats[f2].center;
      if (!c) continue;
      var d = Math.hypot(c[0] - lon, c[1] - lat);
      if (d < bd) { bd = d; best = feats[f2]; }
    }
    return best;
  }

  // ---- 4. Interactive Map Question Widget ----
  W.renderInteractiveMap = function (el, q, onFinish) {
    el.innerHTML = '';
    var wrap = G.util.el('div', 'geo-map-wrap geo-map-interactive');
    el.appendChild(wrap);
    var hint = G.util.el('div', 'geo-map-hint', '👆 直接在地图上点击你认为正确的位置');
    wrap.appendChild(hint);
    var cObj = G.util.canvas(wrap, 0.58, 360);
    var kind = q.map || 'world';
    var locked = false, hoverId = null, clicked = null, resultState = null;

    function getFit() {
      return G.geo.fitFlat(kind, { x: 10, y: 10, w: cObj.w - 20, h: cObj.h - 20 }, q.view);
    }

    function draw() {
      var ctx = cObj.ctx, w = cObj.w, h = cObj.h;
      var fit = getFit();
      ctx.fillStyle = '#cbe9ff'; ctx.fillRect(0, 0, w, h);
      var hl = {};
      if (hoverId && !locked) hl[hoverId] = '#ffe066';
      if (resultState) {
        if (q.target.codes) {
          q.target.codes.forEach(function (c) { hl[c] = '#22c55e'; });
        }
        if (clicked && clicked.feat && !resultState.ok) {
          hl[clicked.feat.id] = '#ef4444';
        }
      }
      G.geo.drawFlat(ctx, kind, fit, { highlight: hl, land: '#a8dc89', border: 'rgba(40,65,40,0.42)' });

      // If point target & answered, show target zone & pin
      if (resultState && q.target.point) {
        var tp = fit.project(q.target.point[0], q.target.point[1]);
        var tpEdge = fit.project(q.target.point[0] + (q.target.r || 4), q.target.point[1]);
        var rad = Math.max(14, Math.abs(tpEdge[0] - tp[0]));
        ctx.fillStyle = 'rgba(34,197,94,0.28)'; ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(tp[0], tp[1], rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.arc(tp[0], tp[1], 5, 0, Math.PI * 2); ctx.fill();
      }
      // Show user click pin
      if (clicked) {
        var up = fit.project(clicked.lon, clicked.lat);
        ctx.fillStyle = resultState && resultState.ok ? '#16a34a' : '#ef4444';
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(up[0], up[1], 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    draw();

    function getLonLat(ev) {
      var rect = cObj.canvas.getBoundingClientRect();
      var x = ev.clientX - rect.left, y = ev.clientY - rect.top;
      return getFit().invert(x, y);
    }

    cObj.canvas.addEventListener('pointermove', function (ev) {
      if (locked) return;
      var ll = getLonLat(ev);
      var f = q.target.codes ? hitFeature(kind, ll[0], ll[1]) : null;
      var nid = f ? f.id : null;
      if (nid !== hoverId) { hoverId = nid; draw(); }
    });

    cObj.canvas.addEventListener('pointerdown', function (ev) {
      if (locked) return;
      locked = true;
      var ll = getLonLat(ev);
      var f = hitFeature(kind, ll[0], ll[1]);
      clicked = { lon: ll[0], lat: ll[1], feat: f };
      var ok = false, pickedLabel = '';
      if (q.target.codes) {
        ok = !!(f && q.target.codes.indexOf(f.id) >= 0);
        pickedLabel = f ? (f.cn || f.id) : '海洋/空白处';
      } else if (q.target.point) {
        var dist = Math.hypot(ll[0] - q.target.point[0], ll[1] - q.target.point[1]);
        ok = dist <= (q.target.r || 5) * 1.15; // slight kid-friendly forgiveness
        pickedLabel = f ? (f.cn || f.id) : '所选位置';
      }
      resultState = { ok: ok };
      hint.textContent = ok ? '🎯 精准命中！' : '❌ 你点到了：' + pickedLabel + '（绿色为正确位置）';
      draw();
      onFinish(ok);
    });
  };
})();
