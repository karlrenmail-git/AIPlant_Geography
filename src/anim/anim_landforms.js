(function () {
  var G = window.GEO;
  if (!G || !G.anims) return;

  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';

  var LANDFORMS = [
    {
      id: 'plain', name: '平原', color: '#22c55e', badge: '海拔 < 200米',
      elev: '一般在 200 米以下',
      relief: '宽广平坦，地面起伏很小',
      tip: '像一片铺平的绿色大地毯，最适合耕种和建城市',
      examples: '东北平原、华北平原、长江中下游平原、亚马孙平原',
      tag1: '海拔 < 200米', tag2: '宽广平坦'
    },
    {
      id: 'hill', name: '丘陵', color: '#84cc16', badge: '海拔 < 500米',
      elev: '一般在 500 米以下（多在 200~500 米）',
      relief: '相对高度较小，坡度和缓，连绵起伏',
      tip: '像一排排柔和的小馒头，坡不陡，常种茶树和果树',
      examples: '东南丘陵、山东丘陵、辽东丘陵',
      tag1: '海拔 < 500米', tag2: '起伏和缓'
    },
    {
      id: 'mountain', name: '山地', color: '#ea580c', badge: '海拔 > 500米',
      elev: '一般在 500 米以上',
      relief: '坡度较陡，峰峦起伏，沟谷较深',
      tip: '高大巍峨、山峰尖耸，有“山峰、山脊、山谷”',
      examples: '喜马拉雅山脉、天山山脉、安第斯山脉',
      tag1: '海拔 > 500米', tag2: '峰峦起伏·坡陡'
    },
    {
      id: 'plateau', name: '高原', color: '#d97706', badge: '海拔 > 500米',
      elev: '一般在 500 米以上',
      relief: '面积较大，外围较陡，内部起伏较为和缓',
      tip: '像一张高高的方桌：边缘陡峭、顶面宽广平缓',
      examples: '青藏高原（世界屋脊）、内蒙古高原、巴西高原',
      tag1: '边缘陡峭', tag2: '顶面起伏小 (>500m)'
    },
    {
      id: 'basin', name: '盆地', color: '#0ea5e9', badge: '四周高·中间低',
      elev: '无固定海拔限制（高盆地/低盆地都有）',
      relief: '四周被山地或高原环绕，中间地势低平',
      tip: '像一个大聚宝盆，四周高高围起，中间低洼平坦',
      examples: '四川盆地、塔里木盆地、柴达木盆地、刚果盆地',
      tag1: '四周高', tag2: '中间低'
    }
  ];

  var STEPS = [{ id: 'all', label: '五种地形总览对比' }].concat(LANDFORMS.map(function (l) {
    return { id: l.id, label: l.name };
  }));

  function injectStyle() {
    if (document.getElementById('style-an-lnd')) return;
    var s = document.createElement('style');
    s.id = 'style-an-lnd';
    s.textContent =
      '.an-lnd-root{font-family:' + FONT + ';color:#1e293b;user-select:none;-webkit-user-select:none}' +
      '.an-lnd-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}' +
      '.an-lnd-tab{border:none;border-radius:999px;padding:6px 13px;font-size:13px;font-weight:600;cursor:pointer;background:#fef3c7;color:#92400e;transition:all .15s;font-family:inherit}' +
      '.an-lnd-tab:hover{background:#fde68a}' +
      '.an-lnd-tab.active{background:linear-gradient(135deg,#d97706,#f59e0b);color:#fff;box-shadow:0 2px 8px rgba(217,119,6,.32)}' +
      '.an-lnd-stage{position:relative;border-radius:14px;overflow:hidden;background:#e0f2fe;border:1px solid #bae6fd}' +
      '.an-lnd-cap{margin-top:8px;padding:8px 12px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;font-size:14px;line-height:1.45;color:#78350f}' +
      '.an-lnd-ctrl{margin-top:8px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0}' +
      '.an-lnd-btn{border:1px solid #cbd5e1;border-radius:8px;padding:6px 11px;font-size:13px;font-weight:600;cursor:pointer;background:#fff;color:#1e293b;font-family:inherit;transition:all .15s}' +
      '.an-lnd-btn:hover{background:#f1f5f9}' +
      '.an-lnd-btn.active{background:#d97706;color:#fff;border-color:#d97706}';
    document.head.appendChild(s);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Elevation profile function for each landform (u in [0, 1] -> meters in [0, 1050])
  function profileElev(id, u) {
    if (id === 'plain') {
      return 85 + Math.sin(u * Math.PI * 3) * 14 + Math.cos(u * Math.PI * 5) * 6;
    }
    if (id === 'hill') {
      return 190 + Math.sin(u * Math.PI * 2.5 - 0.4) * 95 + Math.sin(u * Math.PI * 5.2) * 55 + 50;
    }
    if (id === 'mountain') {
      var p1 = 760 * Math.exp(-Math.pow((u - 0.34) * 5.2, 2));
      var p2 = 920 * Math.exp(-Math.pow((u - 0.64) * 4.8, 2));
      var p3 = 480 * Math.exp(-Math.pow((u - 0.14) * 6.0, 2));
      return 160 + Math.max(p1, p2, p3) * 0.92 + Math.sin(u * 18) * 14;
    }
    if (id === 'plateau') {
      // Steep edges at u=0.16 and u=0.84, flat undulating top ~720m
      var rise = 1 / (1 + Math.exp(-(u - 0.16) * 34));
      var fall = 1 / (1 + Math.exp((u - 0.84) * 34));
      return 120 + rise * fall * (610 + Math.sin(u * Math.PI * 6) * 18);
    }
    // basin: high rims on both sides, low center
    var leftRim = 640 * Math.exp(-Math.pow((u - 0.10) * 6.0, 2));
    var rightRim = 680 * Math.exp(-Math.pow((u - 0.90) * 6.0, 2));
    return 140 + leftRim + rightRim + Math.sin(u * Math.PI * 4) * 10;
  }

  G.anims.register('landforms', {
    title: '五种基本地形',
    create: function (el, opts) {
      opts = opts || {};
      injectStyle();
      el.innerHTML = '';

      var root = G.util.el('div', 'an-lnd-root');
      var tabsEl = G.util.el('div', 'an-lnd-tabs');
      var stageEl = G.util.el('div', 'an-lnd-stage');
      var capEl = G.util.el('div', 'an-lnd-cap');
      var ctrlEl = G.util.el('div', 'an-lnd-ctrl');
      root.appendChild(tabsEl);
      root.appendChild(stageEl);
      root.appendChild(capEl);
      root.appendChild(ctrlEl);
      el.appendChild(root);

      var canvas = document.createElement('canvas');
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.touchAction = 'none';
      stageEl.appendChild(canvas);
      var ctx = canvas.getContext('2d');
      var W = 600, H = 380;

      function resize() {
        var w = stageEl.clientWidth || 600;
        var h = w < 540 ? Math.min(Math.round(w * 1.12), 500) : Math.min(Math.round(w * 0.58), 460);
        var dpr = window.devicePixelRatio || 1;
        canvas.style.height = h + 'px';
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        W = w; H = h;
      }
      resize();

      var initStep = (opts.step && STEPS.some(function (s) { return s.id === opts.step; })) ? opts.step : 'all';
      var state = {
        step: initStep,
        hoverIdx: 3, // default highlight 高原 in overview or clicked
        showLines: true,
        t: 0,
        hits: []
      };

      var tabBtns = {};
      STEPS.forEach(function (st) {
        var b = G.util.el('button', 'an-lnd-tab', st.label);
        b.onclick = function () { setStep(st.id); };
        tabsEl.appendChild(b);
        tabBtns[st.id] = b;
      });

      function updateCaption() {
        if (state.step === 'all') {
          var lf = LANDFORMS[state.hoverIdx] || LANDFORMS[0];
          capEl.textContent = '🏔️ 五种基本地形对比（点击画面切换高亮）—— 当前【' + lf.name + '】：' + lf.elev + '，' + lf.relief + '。';
        } else {
          var cur = LANDFORMS.filter(function (x) { return x.id === state.step; })[0] || LANDFORMS[0];
          capEl.textContent = '✨ 【' + cur.name + '】' + cur.elev + '；' + cur.relief + '。记忆妙招：' + cur.tip + '！';
        }
      }

      function buildControls() {
        ctrlEl.innerHTML = '';
        var toggleBtn = G.util.el('button', 'an-lnd-btn' + (state.showLines ? ' active' : ''), state.showLines ? '📏 隐藏 200m/500m 基准线' : '📏 显示 200m/500m 基准线');
        toggleBtn.onclick = function () {
          state.showLines = !state.showLines;
          buildControls();
        };
        ctrlEl.appendChild(toggleBtn);

        var prevBtn = G.util.el('button', 'an-lnd-btn', '◀ 上一种');
        prevBtn.onclick = function () {
          var idx = STEPS.findIndex(function (s) { return s.id === state.step; });
          setStep(STEPS[(idx - 1 + STEPS.length) % STEPS.length].id);
        };
        var nextBtn = G.util.el('button', 'an-lnd-btn', '下一种 ▶');
        nextBtn.onclick = function () {
          var idx = STEPS.findIndex(function (s) { return s.id === state.step; });
          setStep(STEPS[(idx + 1) % STEPS.length].id);
        };
        ctrlEl.appendChild(prevBtn);
        ctrlEl.appendChild(nextBtn);
      }

      function setStep(stepId) {
        state.step = stepId;
        STEPS.forEach(function (st) {
          tabBtns[st.id].className = 'an-lnd-tab' + (st.id === stepId ? ' active' : '');
        });
        buildControls();
        updateCaption();
      }

      function drawSkyAndClouds(x, y, w, h) {
        var g = ctx.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, '#bae6fd');
        g.addColorStop(0.65, '#e0f2fe');
        g.addColorStop(1, '#f0f9ff');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);

        // Gentle drifting clouds
        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        for (var i = 0; i < 3; i++) {
          var cx = x + ((w * (0.18 + i * 0.34) + state.t * (8 + i * 3)) % (w + 60)) - 30;
          var cy = y + 26 + (i % 2) * 20;
          ctx.beginPath();
          ctx.arc(cx, cy, 14, 0, Math.PI * 2);
          ctx.arc(cx + 14, cy - 4, 17, 0, Math.PI * 2);
          ctx.arc(cx + 30, cy, 13, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      function drawAltitudeLines(x0, x1, baseY, maxHpx) {
        if (!state.showLines) return;
        [
          { m: 0, label: '0m', col: '#0284c7', dash: [] },
          { m: 200, label: '200m', col: '#16a34a', dash: [5, 4] },
          { m: 500, label: '500m', col: '#dc2626', dash: [6, 4] },
          { m: 1000, label: '1000m', col: '#64748b', dash: [3, 4] }
        ].forEach(function (ln) {
          var y = baseY - (ln.m / 1100) * maxHpx;
          ctx.save();
          ctx.strokeStyle = ln.col;
          ctx.lineWidth = ln.m === 0 ? 1.8 : 1.3;
          ctx.setLineDash(ln.dash);
          ctx.beginPath();
          ctx.moveTo(x0, y); ctx.lineTo(x1, y);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = ln.col;
          ctx.font = 'bold 11px ' + FONT;
          ctx.textAlign = 'right';
          ctx.fillText(ln.label, x0 - 4, y + 4);
        });
      }

      // ---- OVERVIEW: 5 landforms side-by-side on shared altitude scale ----
      function renderOverview() {
        drawSkyAndClouds(0, 0, W, H);
        var padL = 56, padR = 14, baseY = H - 72;
        var drawW = W - padL - padR;
        var maxHpx = H - 115;
        var segW = drawW / 5;

        // Subtle column highlight for selected landform
        var selX = padL + state.hoverIdx * segW;
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(selX, 10, segW, baseY - 10);
        ctx.strokeStyle = LANDFORMS[state.hoverIdx].color;
        ctx.lineWidth = 2;
        ctx.strokeRect(selX + 1, 10, segW - 2, baseY - 10);

        drawAltitudeLines(padL, W - padR, baseY, maxHpx);

        // Draw each landform's continuous profile segment + cutaway strata
        LANDFORMS.forEach(function (lf, idx) {
          var sx = padL + idx * segW;
          var N = 36;

          // Back layer (gives pseudo-3D depth!)
          ctx.beginPath();
          ctx.moveTo(sx, baseY);
          for (var i = 0; i <= N; i++) {
            var u = i / N;
            var e = profileElev(lf.id, u);
            ctx.lineTo(sx + u * segW, baseY - (e / 1100) * maxHpx - 10);
          }
          ctx.lineTo(sx + segW, baseY);
          ctx.closePath();
          ctx.fillStyle = lf.id === 'mountain' ? '#78716c' : (lf.id === 'plateau' ? '#d97706' : '#86efac');
          ctx.globalAlpha = 0.55;
          ctx.fill();
          ctx.globalAlpha = 1;

          // Front surface
          ctx.beginPath();
          ctx.moveTo(sx, baseY);
          for (var j = 0; j <= N; j++) {
            var u2 = j / N;
            var e2 = profileElev(lf.id, u2);
            ctx.lineTo(sx + u2 * segW, baseY - (e2 / 1100) * maxHpx);
          }
          ctx.lineTo(sx + segW, baseY);
          ctx.closePath();
          var fg = ctx.createLinearGradient(0, baseY - maxHpx, 0, baseY);
          if (lf.id === 'mountain') {
            fg.addColorStop(0, '#f8fafc');
            fg.addColorStop(0.28, '#a16207');
            fg.addColorStop(0.65, '#65a30d');
            fg.addColorStop(1, '#22c55e');
          } else if (lf.id === 'plateau') {
            fg.addColorStop(0, '#f59e0b');
            fg.addColorStop(0.55, '#d97706');
            fg.addColorStop(1, '#92400e');
          } else if (lf.id === 'basin') {
            fg.addColorStop(0, '#b45309');
            fg.addColorStop(0.55, '#84cc16');
            fg.addColorStop(1, '#4ade80');
          } else if (lf.id === 'hill') {
            fg.addColorStop(0, '#a3e635');
            fg.addColorStop(1, '#22c55e');
          } else {
            fg.addColorStop(0, '#4ade80');
            fg.addColorStop(1, '#16a34a');
          }
          ctx.fillStyle = fg;
          ctx.fill();
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Earth crust base below 0m
          ctx.fillStyle = '#78350f';
          ctx.fillRect(sx, baseY, segW, 12);

          // Bottom label pill & altitude badge
          var isSel = state.hoverIdx === idx;
          var cx = sx + segW / 2;
          roundRect(ctx, sx + 4, baseY + 18, segW - 8, 46, 8);
          ctx.fillStyle = isSel ? lf.color : '#ffffff';
          ctx.fill();
          ctx.strokeStyle = lf.color;
          ctx.lineWidth = isSel ? 2 : 1.2;
          ctx.stroke();

          ctx.fillStyle = isSel ? '#ffffff' : '#0f172a';
          ctx.font = 'bold ' + (W < 540 ? '13px ' : '15px ') + FONT;
          ctx.textAlign = 'center';
          ctx.fillText(lf.name, cx, baseY + 37);

          ctx.fillStyle = isSel ? '#fef9c3' : '#475569';
          var shortBadge = lf.id === 'basin' ? '周高中低' : lf.badge.replace('海拔 ', '').replace('米', 'm');
          ctx.font = (W < 540 ? '11px ' : '12px ') + FONT;
          ctx.fillText(W < 540 ? shortBadge : lf.badge, cx, baseY + 55);

          state.hits.push({ kind: 'col', idx: idx, x: sx, y: 10, w: segW, h: H - 14 });
        });
      }

      // ---- SINGLE LANDFORM DETAIL VIEW ----
      function renderDetail(lf) {
        drawSkyAndClouds(0, 0, W, H);
        var narrow = W < 540;
        var vBox = narrow
          ? { x: 10, y: 10, w: W - 20, h: H * 0.54 }
          : { x: 14, y: 14, w: W * 0.58, h: H - 28 };
        var cBox = narrow
          ? { x: 10, y: H * 0.57, w: W - 20, h: H * 0.40 }
          : { x: W * 0.61, y: 14, w: W * 0.37, h: H - 28 };

        // Viewport frame
        roundRect(ctx, vBox.x, vBox.y, vBox.w, vBox.h, 12);
        ctx.save();
        ctx.clip();
        drawSkyAndClouds(vBox.x, vBox.y, vBox.w, vBox.h);

        var padL = 54, padR = 16;
        var x0 = vBox.x + padL, x1 = vBox.x + vBox.w - padR;
        var baseY = vBox.y + vBox.h - 32;
        var maxHpx = vBox.h - 62;

        drawAltitudeLines(x0, x1, baseY, maxHpx);

        // 3D depth back ridge
        var N = 60;
        ctx.beginPath();
        ctx.moveTo(x0, baseY);
        for (var i = 0; i <= N; i++) {
          var u = i / N;
          var e = profileElev(lf.id, u);
          ctx.lineTo(x0 + u * (x1 - x0), baseY - (e / 1100) * maxHpx - 18);
        }
        ctx.lineTo(x1, baseY);
        ctx.closePath();
        ctx.fillStyle = 'rgba(100,116,139,0.28)';
        ctx.fill();

        // Main landform body
        ctx.beginPath();
        ctx.moveTo(x0, baseY);
        for (var j = 0; j <= N; j++) {
          var u2 = j / N;
          var e2 = profileElev(lf.id, u2);
          ctx.lineTo(x0 + u2 * (x1 - x0), baseY - (e2 / 1100) * maxHpx);
        }
        ctx.lineTo(x1, baseY);
        ctx.closePath();
        var fg = ctx.createLinearGradient(0, baseY - maxHpx, 0, baseY);
        if (lf.id === 'mountain') {
          fg.addColorStop(0, '#f8fafc');
          fg.addColorStop(0.24, '#92400e');
          fg.addColorStop(0.6, '#65a30d');
          fg.addColorStop(1, '#22c55e');
        } else if (lf.id === 'plateau') {
          fg.addColorStop(0, '#fbbf24');
          fg.addColorStop(0.55, '#d97706');
          fg.addColorStop(1, '#92400e');
        } else if (lf.id === 'basin') {
          fg.addColorStop(0, '#b45309');
          fg.addColorStop(0.6, '#84cc16');
          fg.addColorStop(1, '#4ade80');
        } else if (lf.id === 'hill') {
          fg.addColorStop(0, '#bef264');
          fg.addColorStop(1, '#22c55e');
        } else {
          fg.addColorStop(0, '#4ade80');
          fg.addColorStop(1, '#16a34a');
        }
        ctx.fillStyle = fg;
        ctx.fill();
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2; ctx.stroke();

        // Brown underground cutaway rock strata
        ctx.fillStyle = '#92400e';
        ctx.fillRect(x0, baseY, x1 - x0, 20);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x0, baseY + 12, x1 - x0, 12);

        // Feature callout pills on the landform
        var midX = (x0 + x1) / 2;
        var topE = lf.id === 'basin' ? 280 : profileElev(lf.id, 0.5);
        var callY = Math.max(vBox.y + 30, baseY - (topE / 1100) * maxHpx - 36);
        var callTxt = lf.tag1 + ' · ' + lf.tag2;
        ctx.font = 'bold 13px ' + FONT;
        var pillW = Math.min(vBox.w - 30, ctx.measureText(callTxt).width + 26);
        roundRect(ctx, midX - pillW / 2, callY - 14, pillW, 28, 14);
        ctx.fillStyle = lf.color; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
        ctx.fillText(callTxt, midX, callY + 4);

        ctx.restore();
        roundRect(ctx, vBox.x, vBox.y, vBox.w, vBox.h, 12);
        ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 2; ctx.stroke();

        // Detail Info Card
        roundRect(ctx, cBox.x, cBox.y, cBox.w, cBox.h, 12);
        ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.strokeStyle = lf.color; ctx.lineWidth = 2; ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = lf.color;
        ctx.font = 'bold 19px ' + FONT;
        ctx.fillText('🏔️ ' + lf.name, cBox.x + 16, cBox.y + 32);

        var rows = [
          { k: '海拔高度', v: lf.elev },
          { k: '地表起伏', v: lf.relief },
          { k: '记忆妙招', v: lf.tip },
          { k: '典型代表', v: lf.examples }
        ];
        var yCur = cBox.y + (narrow ? 56 : 64);
        var maxChars = Math.max(12, Math.floor((cBox.w - 32) / 13.5));
        rows.forEach(function (r) {
          if (yCur > cBox.y + cBox.h - 14) return;
          ctx.fillStyle = '#64748b'; ctx.font = 'bold 13px ' + FONT;
          ctx.fillText('▪ ' + r.k, cBox.x + 16, yCur);
          yCur += 20;
          ctx.fillStyle = '#0f172a'; ctx.font = '13px ' + FONT;
          var txt = r.v;
          while (txt.length > 0 && yCur <= cBox.y + cBox.h - 8) {
            ctx.fillText(txt.slice(0, maxChars), cBox.x + 24, yCur);
            txt = txt.slice(maxChars);
            yCur += 18;
          }
          yCur += narrow ? 4 : 8;
        });
      }

      function render() {
        state.hits = [];
        ctx.clearRect(0, 0, W, H);
        if (state.step === 'all') {
          renderOverview();
        } else {
          var lf = LANDFORMS.filter(function (x) { return x.id === state.step; })[0] || LANDFORMS[0];
          renderDetail(lf);
        }
      }

      function onPointerDown(e) {
        var rect = canvas.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        for (var i = 0; i < state.hits.length; i++) {
          var h = state.hits[i];
          if (h.kind === 'col' && x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
            state.hoverIdx = h.idx;
            updateCaption();
            return;
          }
        }
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('resize', resize);

      var rafId = 0, lastTs = 0;
      function loop(ts) {
        var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
        lastTs = ts;
        state.t += dt;
        render();
        rafId = requestAnimationFrame(loop);
      }

      setStep(state.step);
      rafId = requestAnimationFrame(loop);

      return {
        destroy: function () {
          cancelAnimationFrame(rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          window.removeEventListener('resize', resize);
          el.innerHTML = '';
        }
      };
    }
  });
})();
