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

  var SITES = [
    { id: 'river', x: 0.44, y: 0.68, name: 'A 河流交汇平原', stars: '⭐⭐⭐⭐⭐ 最适宜！', good: true, desc: '地形平坦、水源充足、土壤肥沃、水陆交通便利，最容易发展成大聚落！' },
    { id: 'mt', x: 0.18, y: 0.34, name: 'B 陡峭高山顶', stars: '⭐ 不适宜', good: false, desc: '地势崎岖、坡度陡、交通不便，不利于建房和耕作。' },
    { id: 'desert', x: 0.80, y: 0.52, name: 'C 干旱沙漠', stars: '⭐ 不适宜', good: false, desc: '降水稀少、极度缺水，植物难以生长，不适合定居。' }
  ];

  var HOUSES = [
    { id: 'bamboo', name: '傣族竹楼（云南西双版纳）', env: '高温多雨、潮湿多虫', feat: '双层高脚架空、陡斜屋顶：通风散热、防潮防虫、便于排水！' },
    { id: 'cave', name: '窑洞（黄土高原）', env: '干旱少雨、黄土深厚', feat: '就地取材在黄土崖壁挖洞：冬暖夏凉、省木料！' },
    { id: 'igloo', name: '冰屋（北极因纽特人）', env: '终年严寒、冰雪遍地', feat: '冰块砌成圆顶、低矮避风门道：抗风保温、就地取材！' },
    { id: 'courtyard', name: '四合院（北京）', env: '冬季寒冷多风、四季分明', feat: '坐北朝南、四周合围：冬季挡风保暖，院内阳光充足！' },
    { id: 'yurt', name: '蒙古包（内蒙古草原）', env: '草原广阔、游牧生活', feat: '圆形毡房骨架：抗大风、容易拆卸搬迁！' }
  ];

  GEO.anims.register('settlement', {
    title: '聚落',
    create: function (el, opts) {
      opts = opts || {};
      el.innerHTML = '';
      var root = G.util.el('div', 'an-settle-root');
      root.style.cssText = 'font-family:' + FONT + ';color:#1e293b;user-select:none;';
      el.appendChild(root);

      var STEPS = [
        { id: 'types', label: '🏘️ 乡村与城市' },
        { id: 'location', label: '📍 聚落形成条件' },
        { id: 'houses', label: '🏡 民居与环境' }
      ];
      var step = STEPS.some(function (s) { return s.id === opts.step; }) ? opts.step : 'types';

      var tabBar = G.util.el('div', 'an-settle-tabs');
      tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      root.appendChild(tabBar);
      var tabBtns = {};
      STEPS.forEach(function (s) {
        var b = G.util.el('button', 'an-settle-tab', s.label);
        b.style.cssText = 'border:none;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';';
        b.onclick = function () { setStep(s.id); };
        tabBar.appendChild(b);
        tabBtns[s.id] = b;
      });

      var cvWrap = G.util.el('div', 'an-settle-cv');
      cvWrap.style.cssText = 'border-radius:12px;overflow:hidden;background:#e8f4fd;border:1px solid #d5e6f5;';
      root.appendChild(cvWrap);
      var cv = G.util.canvas(cvWrap, 0.58, 460);

      var ctrl = G.util.el('div', 'an-settle-ctrl');
      ctrl.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:8px;padding:8px 12px;background:#f4f8fc;border-radius:10px;font-size:13px;';
      root.appendChild(ctrl);

      var cap = G.util.el('div', 'an-settle-cap');
      cap.style.cssText = 'margin-top:8px;padding:8px 12px;background:#fff8e6;border-left:4px solid #f59e0b;border-radius:8px;font-size:14px;line-height:1.5;color:#334155;';
      root.appendChild(cap);

      var state = {
        urbanT: 20, // 0=乡村, 50=小镇, 100=大城市
        siteId: 'river',
        houseIdx: 0
      };

      function btnStyle(active, color) {
        return 'border:none;border-radius:8px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:' + FONT + ';' +
          (active ? 'background:' + (color || '#2563eb') + ';color:#fff;' : 'background:#e2e8f0;color:#334155;');
      }

      function buildControls() {
        ctrl.innerHTML = '';
        if (step === 'types') {
          var b1 = G.util.el('button', '', '🌾 乡村');
          b1.style.cssText = btnStyle(state.urbanT < 35, '#16a34a');
          b1.onclick = function () { state.urbanT = 10; buildControls(); updateCaption(); render(); };
          var b2 = G.util.el('button', '', '🏙️ 城市');
          b2.style.cssText = btnStyle(state.urbanT >= 65, '#2563eb');
          b2.onclick = function () { state.urbanT = 95; buildControls(); updateCaption(); render(); };
          var lbl = G.util.el('span', '', '演变进度：');
          var sl = G.util.el('input');
          sl.type = 'range'; sl.min = 0; sl.max = 100; sl.value = state.urbanT;
          sl.style.cssText = 'flex:1;min-width:110px;accent-color:#2563eb;';
          sl.oninput = function () { state.urbanT = Number(sl.value); updateCaption(); render(); };
          ctrl.appendChild(b1); ctrl.appendChild(b2); ctrl.appendChild(lbl); ctrl.appendChild(sl);
        } else if (step === 'location') {
          SITES.forEach(function (s) {
            var b = G.util.el('button', '', s.name);
            b.style.cssText = btnStyle(state.siteId === s.id, s.good ? '#16a34a' : '#d97706');
            b.onclick = function () { state.siteId = s.id; buildControls(); updateCaption(); render(); };
            ctrl.appendChild(b);
          });
        } else {
          HOUSES.forEach(function (h, i) {
            var b = G.util.el('button', '', h.name.split('（')[0]);
            b.style.cssText = btnStyle(state.houseIdx === i);
            b.onclick = function () { state.houseIdx = i; buildControls(); updateCaption(); render(); };
            ctrl.appendChild(b);
          });
        }
      }

      function updateCaption() {
        if (step === 'types') {
          if (state.urbanT < 35) cap.textContent = '乡村聚落（农村、牧村、渔村、林场）：房屋矮小稀疏，周围有大片农田草场，居民主要从事农业生产。';
          else if (state.urbanT < 70) cap.textContent = '乡村 → 城镇：随着人口增加、道路修建和商业发展，房屋变密变高，逐渐形成集镇！';
          else cap.textContent = '城市聚落：高楼林立、交通纵横、学校医院商场齐全，居民主要从事工业和服务业！';
        } else if (step === 'location') {
          var s = SITES.filter(function (x) { return x.id === state.siteId; })[0];
          cap.textContent = s.name + '（' + s.stars + '）：' + s.desc;
        } else {
          var h = HOUSES[state.houseIdx];
          cap.textContent = '【' + h.name + '】当地环境：' + h.env + ' → ' + h.feat;
        }
      }

      function setStep(s) {
        step = s;
        STEPS.forEach(function (it) {
          var b = tabBtns[it.id];
          b.style.background = it.id === step ? '#2563eb' : '#e2e8f0';
          b.style.color = it.id === step ? '#fff' : '#334155';
        });
        buildControls();
        updateCaption();
        render();
      }

      function onPointerDown(e) {
        if (step !== 'location') return;
        var rect = cv.canvas.getBoundingClientRect();
        var x = e.clientX - rect.left, y = e.clientY - rect.top;
        SITES.forEach(function (s) {
          if (Math.hypot(s.x * cv.w - x, s.y * cv.h - y) < 38) {
            state.siteId = s.id;
            buildControls();
            updateCaption();
            render();
          }
        });
      }
      cv.canvas.addEventListener('pointerdown', onPointerDown);

      function drawTypes(ctx, w, h) {
        var t = state.urbanT / 100;
        var sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
        sky.addColorStop(0, '#7dd3fc'); sky.addColorStop(1, '#e0f2fe');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

        var groundY = h * 0.68;
        // Ground transitions from lush farmland to urban gray-green
        ctx.fillStyle = t < 0.5 ? '#86efac' : '#cbd5e1';
        ctx.fillRect(0, groundY, w, h - groundY);

        // Farmland strips fade out as urban grows
        if (t < 0.7) {
          ctx.save(); ctx.globalAlpha = 1 - t / 0.7;
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(w * 0.05, groundY + 18, w * 0.35, h * 0.22);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(w * 0.58, groundY + 18, w * 0.35, h * 0.22);
          ctx.restore();
        }

        // Road widens
        var roadH = 12 + t * 24;
        ctx.fillStyle = '#475569';
        ctx.fillRect(0, groundY + 4, w, roadH);
        if (t > 0.4) {
          ctx.strokeStyle = '#facc15'; ctx.setLineDash([12, 10]); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, groundY + 4 + roadH / 2); ctx.lineTo(w, groundY + 4 + roadH / 2); ctx.stroke();
          ctx.setLineDash([]);
        }

        // Buildings: cottages when t small -> tall skyscrapers when t large
        var count = Math.round(3 + t * 7);
        for (var i = 0; i < count; i++) {
          var bx = w * (0.08 + (i / Math.max(1, count - 1)) * 0.76);
          var bw = Math.min(54, w * 0.085);
          var bh = (28 + (i % 3) * 10) + t * (65 + (i % 4) * 28);
          var by = groundY - bh;
          ctx.fillStyle = t < 0.45 ? '#fef3c7' : (i % 2 === 0 ? '#60a5fa' : '#94a3b8');
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5; ctx.strokeRect(bx, by, bw, bh);

          // Pitched roof only when rural
          if (t < 0.45) {
            ctx.beginPath();
            ctx.moveTo(bx - 5, by); ctx.lineTo(bx + bw / 2, by - 18); ctx.lineTo(bx + bw + 5, by); ctx.closePath();
            ctx.fillStyle = '#ef4444'; ctx.fill();
          } else {
            ctx.fillStyle = '#fef08a';
            for (var wy = by + 8; wy < groundY - 12; wy += 16) {
              ctx.fillRect(bx + 7, wy, 7, 8);
              if (bw > 30) ctx.fillRect(bx + bw - 14, wy, 7, 8);
            }
          }
        }

        var stage = t < 0.35 ? '🌾 乡村聚落（房屋矮疏、农田广）' : (t < 0.7 ? '🏘️ 集镇（逐步发展中）' : '🏙️ 城市聚落（高楼林立、交通发达）');
        pill(ctx, stage, w * 0.5, 22, '#ffffff', '#1e3a8a', 14);
      }

      function drawLocation(ctx, w, h) {
        var sky = ctx.createLinearGradient(0, 0, 0, h * 0.45);
        sky.addColorStop(0, '#93c5fd'); sky.addColorStop(1, '#e0f2fe');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

        // Plain
        ctx.fillStyle = '#86efac'; ctx.fillRect(0, h * 0.45, w * 0.68, h * 0.55);
        // Desert on right
        ctx.fillStyle = '#fde68a'; ctx.fillRect(w * 0.65, h * 0.45, w * 0.35, h * 0.55);
        // Mountains on left
        ctx.beginPath();
        ctx.moveTo(0, h * 0.55); ctx.lineTo(w * 0.16, h * 0.22); ctx.lineTo(w * 0.32, h * 0.55); ctx.closePath();
        ctx.fillStyle = '#78716c'; ctx.fill();
        ctx.beginPath();
        ctx.moveTo(w * 0.16, h * 0.22); ctx.lineTo(w * 0.12, h * 0.31); ctx.lineTo(w * 0.20, h * 0.31); ctx.closePath();
        ctx.fillStyle = '#ffffff'; ctx.fill();

        // Winding river confluence across plain
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 18; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(w * 0.34, h * 0.45);
        ctx.quadraticCurveTo(w * 0.44, h * 0.68, w * 0.55, h);
        ctx.stroke();
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(w * 0.56, h * 0.45);
        ctx.quadraticCurveTo(w * 0.50, h * 0.62, w * 0.44, h * 0.68);
        ctx.stroke();

        // Site markers
        SITES.forEach(function (s) {
          var sx = s.x * w, sy = s.y * h;
          var sel = state.siteId === s.id;
          ctx.beginPath(); ctx.arc(sx, sy, sel ? 18 : 13, 0, Math.PI * 2);
          ctx.fillStyle = sel ? (s.good ? '#16a34a' : '#dc2626') : '#ffffff';
          ctx.fill();
          ctx.strokeStyle = s.good ? '#16a34a' : '#d97706'; ctx.lineWidth = 3; ctx.stroke();
          ctx.font = '16px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(s.good ? '🏘️' : '❓', sx, sy + 1);
          pill(ctx, s.name, G.util.clamp(sx, 72, w - 72), sy - 26, sel ? (s.good ? '#dcfce7' : '#fee2e2') : '#ffffff', '#1e293b', 13);
        });

        var cur = SITES.filter(function (x) { return x.id === state.siteId; })[0];
        pill(ctx, '点击选址测试：' + cur.stars, w * 0.5, 20, '#ffffff', cur.good ? '#15803d' : '#b45309', 14);
      }

      function drawHouseSketch(ctx, id, cx, cy, s) {
        ctx.save();
        if (id === 'bamboo') {
          // Stilts
          ctx.strokeStyle = '#92400e'; ctx.lineWidth = 4;
          for (var i = -2; i <= 2; i++) {
            ctx.beginPath(); ctx.moveTo(cx + i * s * 0.22, cy + s * 0.15); ctx.lineTo(cx + i * s * 0.22, cy + s * 0.55); ctx.stroke();
          }
          // Upper room
          ctx.fillStyle = '#fde68a'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.5;
          ctx.fillRect(cx - s * 0.52, cy - s * 0.22, s * 1.04, s * 0.38);
          ctx.strokeRect(cx - s * 0.52, cy - s * 0.22, s * 1.04, s * 0.38);
          // Steep double pitched roof
          ctx.beginPath();
          ctx.moveTo(cx - s * 0.72, cy - s * 0.18);
          ctx.lineTo(cx, cy - s * 0.68);
          ctx.lineTo(cx + s * 0.72, cy - s * 0.18);
          ctx.closePath();
          ctx.fillStyle = '#15803d'; ctx.fill(); ctx.stroke();
        } else if (id === 'cave') {
          // Loess cliff
          ctx.fillStyle = '#d4a359'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.5;
          rrect(ctx, cx - s * 0.78, cy - s * 0.52, s * 1.56, s * 1.05, 10);
          ctx.fill(); ctx.stroke();
          // Two arched caves
          [-0.36, 0.36].forEach(function (dx) {
            ctx.beginPath();
            ctx.arc(cx + dx * s, cy + s * 0.05, s * 0.26, Math.PI, 0);
            ctx.lineTo(cx + dx * s + s * 0.26, cy + s * 0.53);
            ctx.lineTo(cx + dx * s - s * 0.26, cy + s * 0.53);
            ctx.closePath();
            ctx.fillStyle = '#fef3c7'; ctx.fill(); ctx.stroke();
            // Lattice window
            ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(cx + dx * s, cy - s * 0.21); ctx.lineTo(cx + dx * s, cy + s * 0.53);
            ctx.moveTo(cx + dx * s - s * 0.26, cy + s * 0.12); ctx.lineTo(cx + dx * s + s * 0.26, cy + s * 0.12);
            ctx.stroke();
            ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.5;
          });
        } else if (id === 'igloo') {
          // Ice dome
          ctx.beginPath();
          ctx.arc(cx - s * 0.08, cy + s * 0.45, s * 0.62, Math.PI, 0);
          ctx.closePath();
          ctx.fillStyle = '#e0f2fe'; ctx.fill();
          ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2.5; ctx.stroke();
          // Ice block lines
          ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx - s * 0.66, cy + s * 0.22); ctx.lineTo(cx + s * 0.50, cy + s * 0.22);
          ctx.moveTo(cx - s * 0.54, cy); ctx.lineTo(cx + s * 0.38, cy);
          ctx.stroke();
          // Low entrance tunnel
          ctx.beginPath();
          ctx.arc(cx + s * 0.52, cy + s * 0.45, s * 0.24, Math.PI, 0);
          ctx.closePath();
          ctx.fillStyle = '#bae6fd'; ctx.fill();
          ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2.5; ctx.stroke();
        } else if (id === 'courtyard') {
          // Bird's-eye schematic of Siheyuan
          ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 2.5;
          ctx.fillRect(cx - s * 0.68, cy - s * 0.52, s * 1.36, s * 1.04);
          ctx.strokeRect(cx - s * 0.68, cy - s * 0.52, s * 1.36, s * 1.04);
          // 4 tiled roofs around central courtyard
          ctx.fillStyle = '#64748b';
          ctx.fillRect(cx - s * 0.58, cy - s * 0.46, s * 1.16, s * 0.24); // North main
          ctx.fillRect(cx - s * 0.58, cy + s * 0.26, s * 1.16, s * 0.20); // South
          ctx.fillRect(cx - s * 0.62, cy - s * 0.16, s * 0.22, s * 0.36); // West
          ctx.fillRect(cx + s * 0.40, cy - s * 0.16, s * 0.22, s * 0.36); // East
          // Courtyard tree
          ctx.beginPath(); ctx.arc(cx, cy + s * 0.02, s * 0.14, 0, Math.PI * 2);
          ctx.fillStyle = '#22c55e'; ctx.fill();
        } else {
          // Yurt (蒙古包)
          ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2.5;
          ctx.fillRect(cx - s * 0.62, cy - s * 0.05, s * 1.24, s * 0.55);
          ctx.strokeRect(cx - s * 0.62, cy - s * 0.05, s * 1.24, s * 0.55);
          ctx.beginPath();
          ctx.moveTo(cx - s * 0.65, cy - s * 0.05);
          ctx.quadraticCurveTo(cx, cy - s * 0.62, cx + s * 0.65, cy - s * 0.05);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          // Door
          ctx.fillStyle = '#dc2626';
          rrect(ctx, cx - s * 0.15, cy + s * 0.12, s * 0.30, s * 0.38, 4);
          ctx.fill();
        }
        ctx.restore();
      }

      function drawHouses(ctx, w, h) {
        var cur = HOUSES[state.houseIdx];
        var bgCol = cur.id === 'igloo' ? '#dbeafe' : (cur.id === 'cave' ? '#fef3c7' : '#ecfdf5');
        ctx.fillStyle = bgCol; ctx.fillRect(0, 0, w, h);

        // Ground strip
        ctx.fillStyle = cur.id === 'igloo' ? '#ffffff' : (cur.id === 'cave' ? '#d97706' : '#4ade80');
        ctx.fillRect(0, h * 0.72, w, h * 0.28);

        var s = Math.min(w * 0.24, h * 0.34, 125);
        drawHouseSketch(ctx, cur.id, w * 0.5, h * 0.52, s);

        pill(ctx, '🏡 ' + cur.name, w * 0.5, 22, '#ffffff', '#1e3a8a', 14);
        pill(ctx, '自然环境：' + cur.env, w * 0.5, h * 0.86, '#ffffff', '#334155', 13);
      }

      function render() {
        var ctx = cv.ctx, w = cv.w, h = cv.h;
        ctx.clearRect(0, 0, w, h);
        if (step === 'types') drawTypes(ctx, w, h);
        else if (step === 'location') drawLocation(ctx, w, h);
        else drawHouses(ctx, w, h);
      }

      function onResize() {
        var w = cvWrap.clientWidth || 600;
        var aspect = w < 500 ? 0.82 : 0.56;
        var h = Math.max(270, Math.min(w * aspect, 460));
        var d = window.devicePixelRatio || 1;
        cv.canvas.style.height = h + 'px';
        cv.canvas.width = Math.round(w * d);
        cv.canvas.height = Math.round(h * d);
        cv.ctx.setTransform(d, 0, 0, d, 0, 0);
        cv.w = w; cv.h = h;
        render();
      }
      window.addEventListener('resize', onResize);

      setStep(step);
      onResize();

      return {
        destroy: function () {
          window.removeEventListener('resize', onResize);
          cv.canvas.removeEventListener('pointerdown', onPointerDown);
        }
      };
    }
  });
})();
