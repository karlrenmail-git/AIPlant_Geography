(function () {
  var G = window.GEO = window.GEO || {};
  G.units = G.units || [];
  G.registerUnit = function (u) { G.units.push(u); };
  G.anims = G.anims || {
    list: {},
    register: function (id, def) { def.id = id; this.list[id] = def; },
    get: function (id) { return this.list[id]; }
  };
  // tiny helpers shared by everything
  G.util = {
    el: function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; },
    shuffle: function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; },
    clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    esc: function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); },
    // create a HiDPI canvas filling parent width with given aspect; returns {canvas, ctx, w, h, resize}
    canvas: function (parent, aspect, maxH) {
      var c = document.createElement('canvas'); c.style.display = 'block'; c.style.width = '100%'; c.style.touchAction = 'none';
      parent.appendChild(c);
      var o = { canvas: c, ctx: c.getContext('2d'), w: 0, h: 0 };
      o.resize = function () {
        var w = parent.clientWidth || 600, h = Math.min(w * (aspect || 0.6), maxH || 520), d = window.devicePixelRatio || 1;
        c.style.height = h + 'px'; c.width = Math.round(w * d); c.height = Math.round(h * d);
        o.ctx.setTransform(d, 0, 0, d, 0, 0); o.w = w; o.h = h;
      };
      o.resize();
      return o;
    }
  };
})();
