(function () {
  var G = window.GEO = window.GEO || {};
  var R = Math.PI / 180;
  var geo = G.geo = {};

  // orthographic projection on unit sphere; view centered at lon0,lat0
  geo.orthographic = function (lon, lat, lon0, lat0) {
    var l = (lon - lon0) * R, p = lat * R, p0 = lat0 * R;
    var cosc = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l);
    return { x: Math.cos(p) * Math.sin(l), y: -(Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l)), visible: cosc >= 0 };
  };

  // Natural Earth I projection (unscaled; x in about [-2.73,2.73], y in [-1.42,1.42], y up)
  geo.naturalEarth = function (lon, lat) {
    var l = lon * R, p = lat * R, p2 = p * p, p4 = p2 * p2;
    return [l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4))),
      p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)))];
  };
  // inverse via Newton iteration (for click -> lon/lat)
  geo.naturalEarthInvert = function (x, y) {
    var p = y, i = 25, d;
    do {
      var p2 = p * p, p4 = p2 * p2;
      d = (p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4))) - y) /
        (1.007226 + p2 * (0.015085 * 3 + p4 * (-0.044475 * 7 + 0.028874 * 9 * p2 - 0.005916 * 11 * p4)));
      p -= d;
    } while (Math.abs(d) > 1e-6 && --i > 0);
    var q2 = p * p;
    return [x / (0.8707 + q2 * (-0.131979 + q2 * (-0.013791 + q2 * q2 * q2 * (0.003971 - 0.001529 * q2)))) / R, p / R];
  };
  // China map projection: simple equirectangular scaled by cos(36deg)
  var K = Math.cos(36 * R);
  geo.chinaProj = function (lon, lat) { return [(lon - 105) * K, lat]; };
  geo.chinaInvert = function (x, y) { return [x / K + 105, y]; };

  // ---- globe drawing (canvas) ----
  function ringPath(ctx, ring, cx, cy, r, lon0, lat0) {
    // draws visible parts of a ring; clips at horizon by projecting edge points onto circle
    var started = false, prevVis = false, last = null;
    for (var i = 0; i < ring.length; i += 2) {
      var p = geo.orthographic(ring[i], ring[i + 1], lon0, lat0);
      var X = cx + p.x * r, Y = cy + p.y * r;
      if (p.visible) {
        if (!started) { ctx.moveTo(X, Y); started = true; }
        else if (!prevVis && last) { // re-entering: start at horizon
          var n = Math.hypot(p.x, p.y) || 1; ctx.lineTo(cx + p.x / n * r, cy + p.y / n * r); ctx.lineTo(X, Y);
        } else ctx.lineTo(X, Y);
      } else if (started) {
        var m = Math.hypot(p.x, p.y) || 1; ctx.lineTo(cx + p.x / m * r, cy + p.y / m * r);
      }
      prevVis = p.visible; last = p;
    }
    if (started) ctx.closePath();
  }
  geo.drawGlobe = function (ctx, cx, cy, r, o) {
    o = o || {};
    var lon0 = o.lon0 || 0, lat0 = o.lat0 == null ? 0 : o.lat0;
    ctx.save();
    // ocean
    var g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
    g.addColorStop(0, o.oceanLight || '#6cc0ff'); g.addColorStop(1, o.ocean || '#2a78c8');
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.clip();
    // land
    var W = (G.mapData && G.mapData.world) || [];
    var hl = o.highlight || {};
    for (var f = 0; f < W.length; f++) {
      var feat = W[f];
      ctx.beginPath();
      for (var k = 0; k < feat.rings.length; k++) ringPath(ctx, feat.rings[k], cx, cy, r, lon0, lat0);
      ctx.fillStyle = hl[feat.id] || o.land || '#7cc576';
      ctx.fill();
      if (o.borders) { ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 0.5; ctx.stroke(); }
    }
    // graticule
    var step = o.graticule == null ? 15 : o.graticule;
    if (step) {
      ctx.strokeStyle = o.gridColor || 'rgba(255,255,255,.45)'; ctx.lineWidth = 0.8;
      for (var lat = -90 + step; lat < 90; lat += step) drawLine(ctx, function (t) { return [t, lat]; }, -180, 180, cx, cy, r, lon0, lat0);
      for (var lon = -180; lon < 180; lon += step) drawLine(ctx, function (t) { return [lon, t]; }, -90, 90, cx, cy, r, lon0, lat0);
    }
    if (o.equator !== false) {
      ctx.strokeStyle = o.equatorColor || '#ff5a5a'; ctx.lineWidth = 1.8;
      drawLine(ctx, function (t) { return [t, 0]; }, -180, 180, cx, cy, r, lon0, lat0);
    }
    // night shade
    if (o.shade) {
      var sLon = o.shade.sunLon, sLat = o.shade.sunLat;
      // draw many small segments darkened by angle from subsolar point
      var sp = geo.orthographic(sLon, sLat, lon0, lat0);
      // terminator circle: points 90deg from subsolar point
      ctx.beginPath();
      var pts = [];
      for (var a = 0; a <= 360; a += 3) {
        var ll = destPoint(sLat, sLon, a, 90);
        pts.push(geo.orthographic(ll[1], ll[0], lon0, lat0));
      }
      // build night polygon: terminator visible part + horizon arc on the night side
      ctx.fillStyle = o.shade.color || 'rgba(0,10,40,.55)';
      var anti = { x: -sp.x, y: -sp.y };
      // analytic night region: horizon half-circle + projected terminator half-ellipse (rotated frame, sun toward +x)
      var aS = Math.hypot(sp.x, sp.y), szS = Math.sqrt(Math.max(0, 1 - aS * aS)) * (sp.visible ? 1 : -1);
      var phi = aS > 1e-6 ? Math.atan2(sp.y, sp.x) : 0;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(phi); ctx.beginPath();
      ctx.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5, false);
      for (var tt = Math.PI; tt >= 0; tt -= Math.PI / 60) ctx.lineTo(-szS * Math.sin(tt) * r, Math.cos(tt) * r);
      ctx.closePath(); ctx.fill(); ctx.restore();
      if (o.shade.line !== false) {
        ctx.strokeStyle = o.shade.lineColor || '#ffd34d'; ctx.lineWidth = 2; ctx.beginPath(); var st = false;
        for (var q = 0; q < pts.length; q++) { var P = pts[q]; if (P.visible) { if (!st) { ctx.moveTo(cx + P.x * r, cy + P.y * r); st = true; } else ctx.lineTo(cx + P.x * r, cy + P.y * r); } else st = false; }
        ctx.stroke();
      }
    }
    ctx.restore();
    // rim
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.strokeStyle = o.rim || 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.5; ctx.stroke();
  };
  function drawLine(ctx, fn, a, b, cx, cy, r, lon0, lat0) {
    ctx.beginPath(); var st = false;
    for (var t = a; t <= b; t += 2) {
      var ll = fn(t), p = geo.orthographic(ll[0], ll[1], lon0, lat0);
      if (p.visible) { if (!st) { ctx.moveTo(cx + p.x * r, cy + p.y * r); st = true; } else ctx.lineTo(cx + p.x * r, cy + p.y * r); } else st = false;
    }
    ctx.stroke();
  }
  geo.drawLine = drawLine;
  // destination point given start lat/lon, bearing (deg), angular distance (deg) -> [lat, lon]
  function destPoint(lat, lon, brg, dist) {
    var p1 = lat * R, l1 = lon * R, b = brg * R, d = dist * R;
    var p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
    var l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
    return [p2 / R, ((l2 / R + 540) % 360) - 180];
  }
  geo.destPoint = destPoint;

  // ---- flat map drawing helpers (canvas) ----
  // fit a projection into a box; returns {project(lon,lat)->[x,y], invert(x,y)->[lon,lat]}
  geo.fitFlat = function (kind, box, view) {
    var P = kind === 'china' ? geo.chinaProj : geo.naturalEarth;
    var I = kind === 'china' ? geo.chinaInvert : geo.naturalEarthInvert;
    view = view || (kind === 'china' ? [73, 3, 136, 54] : [-180, -60, 180, 85]);
    var xs = [], ys = [];
    for (var i = 0; i <= 10; i++) for (var j = 0; j <= 10; j++) {
      var p = P(view[0] + (view[2] - view[0]) * i / 10, view[1] + (view[3] - view[1]) * j / 10); xs.push(p[0]); ys.push(p[1]);
    }
    var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
    var s = Math.min(box.w / (x1 - x0), box.h / (y1 - y0));
    var ox = box.x + (box.w - (x1 - x0) * s) / 2, oy = box.y + (box.h - (y1 - y0) * s) / 2;
    return {
      scale: s,
      project: function (lon, lat) { var p = P(lon, lat); return [ox + (p[0] - x0) * s, oy + (y1 - p[1]) * s]; },
      invert: function (x, y) { return I((x - ox) / s + x0, y1 - (y - oy) / s); }
    };
  };
  geo.drawFlat = function (ctx, kind, fit, o) {
    o = o || {};
    var feats = kind === 'china' ? G.mapData.china : G.mapData.world, hl = o.highlight || {};
    for (var f = 0; f < feats.length; f++) {
      var ft = feats[f]; ctx.beginPath();
      for (var k = 0; k < ft.rings.length; k++) {
        var r = ft.rings[k];
        for (var i = 0; i < r.length; i += 2) { var p = fit.project(r[i], r[i + 1]); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
        ctx.closePath();
      }
      ctx.fillStyle = hl[ft.id] || o.land || '#9ed27a'; ctx.fill();
      ctx.strokeStyle = o.border || 'rgba(60,60,60,.35)'; ctx.lineWidth = o.borderWidth || 0.6; ctx.stroke();
    }
    if (kind === 'china' && o.nineDash !== false) {
      ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 1;
      G.mapData.chinaLines.forEach(function (r) { ctx.beginPath(); for (var i = 0; i < r.length; i += 2) { var p = fit.project(r[i], r[i + 1]); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); } ctx.closePath(); ctx.fillStyle = '#8a6d3b'; ctx.fill(); });
    }
  };
})();
