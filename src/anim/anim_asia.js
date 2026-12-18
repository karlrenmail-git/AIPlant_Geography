(function () {
  var G = window.GEO = window.GEO || {};
  var U = G.util;

  var STEPS = [
    { id: 'position', label: '位置与分界' },
    { id: 'terrain', label: '地势中高周低' },
    { id: 'rivers', label: '放射状水系' },
    { id: 'climate', label: '气候三大特点' }
  ];

  var BOUNDS = [
    { name: '亚欧分界线', desc: '乌拉尔山—乌拉尔河—里海—大高加索山—黑海—土耳其海峡', pts: [[60, 68], [59, 55], [52, 51], [50, 42], [44, 43], [36, 43], [29, 41]], color: '#ef4444' },
    { name: '亚非分界线：苏伊士运河', desc: '沟通红海与地中海，亚洲与非洲的分界', pts: [[32.3, 31.2], [32.6, 29.9]], color: '#f59e0b' },
    { name: '亚北美分界线：白令海峡', desc: '沟通北冰洋与太平洋，国际日期变更线穿过', pts: [[170, 66], [178, 65]], color: '#8b5cf6' }
  ];

  var RIVERS = [
    { name: '鄂毕河', dir: '注入北冰洋', pts: [[86, 52], [82, 56], [76, 61], [69, 66.5]], color: '#38bdf8' },
    { name: '叶尼塞河', dir: '注入北冰洋', pts: [[94, 51], [92, 57], [89, 63], [83, 71]], color: '#38bdf8' },
    { name: '勒拿河', dir: '注入北冰洋', pts: [[108, 54], [120, 60], [129, 64], [126, 72.5]], color: '#38bdf8' },
    { name: '黄河', dir: '注入太平洋', pts: [[96, 35], [104, 36], [108, 40.5], [111, 35], [119, 37.8]], color: '#f59e0b' },
    { name: '长江', dir: '注入太平洋', pts: [[91, 33.5], [99, 28], [106, 29.5], [114, 30.5], [121.5, 31.2]], color: '#2563eb' },
    { name: '湄公河', dir: '注入太平洋', pts: [[95, 33], [100, 22], [105, 15], [106.5, 10]], color: '#2563eb' },
    { name: '恒河', dir: '注入印度洋', pts: [[79, 30.5], [83, 25.5], [89, 22.5]], color: '#10b981' },
    { name: '印度河', dir: '注入印度洋', pts: [[81, 32], [74, 35], [71, 29], [67.5, 24]], color: '#10b981' }
  ];

  var CLIMATES = [
    { name: '热带雨林气候', color: '#15803d', lonlat: [110, 0], desc: '马来群岛一带，全年高温多雨' },
    { name: '热带季风气候', color: '#22c55e', lonlat: [79, 20], desc: '印度半岛与中南半岛，全年高温，分旱雨两季' },
    { name: '亚热带季风气候', color: '#84cc16', lonlat: [114, 29], desc: '中国南方、日本南部，夏季高温多雨、冬季温和少雨' },
    { name: '温带季风气候', color: '#eab308', lonlat: [118, 40], desc: '中国北方、朝鲜半岛、日本北部，夏季高温多雨、冬季寒冷干燥' },
    { name: '温带大陆性气候', color: '#f97316', lonlat: [80, 48], desc: '亚洲分布最广！冬冷夏热，温差大，降水少' },
    { name: '高原山地气候', color: '#8b5cf6', lonlat: [88, 33], desc: '青藏高原及高山地区，海拔高、气温低、垂直变化显著' },
    { name: '热带沙漠气候', color: '#fcd34d', lonlat: [45, 24], desc: '阿拉伯半岛，全年炎热干燥' },
    { name: '寒带气候', color: '#60a5fa', lonlat: [105, 70], desc: '北冰洋沿岸，终年严寒，降水稀少' }
  ];

  G.anims.register('asia', {
    title: '亚洲的自然环境',
    create: function (el, opts) {
      el.innerHTML = '';
      var step = (opts && opts.step) || 'position';
      if (!STEPS.some(function (s) { return s.id === step; })) step = 'position';
      var playing = true, t = 0, raf = 0, selClimate = 4, selBound = -1, showProfile = true;

      var wrap = U.el('div', '');
      wrap.style.cssText = 'background:#f8fbff;border-radius:14px;padding:10px;font-family:"PingFang SC","Microsoft YaHei",sans-serif;';
      el.appendChild(wrap);

      var bar = U.el('div', '');
      bar.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;';
      wrap.appendChild(bar);

      var stage = U.el('div', '');
      stage.style.cssText = 'position:relative;border-radius:12px;overflow:hidden;border:1.5px solid #dbeafe;background:#dff0ff;';
      wrap.appendChild(stage);

      var ctrl = U.el('div', '');
      ctrl.style.cssText = 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:8px;font-size:13px;';
      wrap.appendChild(ctrl);

      var cap = U.el('div', '');
      cap.style.cssText = 'margin-top:6px;padding:8px 12px;border-radius:10px;background:#eff6ff;color:#1e3a8a;font-size:14px;font-weight:600;line-height:1.5;';
      wrap.appendChild(cap);

      var cObj = U.canvas(stage, 0.58, 430);

      function buildBar() {
        bar.innerHTML = '';
        STEPS.forEach(function (s) {
          var b = U.el('button', '', s.label);
          b.style.cssText = 'border:none;padding:6px 12px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;' +
            (s.id === step ? 'background:#2563eb;color:#fff;' : 'background:#e2e8f0;color:#334155;');
          b.onclick = function () { step = s.id; buildBar(); buildCtrl(); };
          bar.appendChild(b);
        });
      }

      function buildCtrl() {
        ctrl.innerHTML = '';
        if (step === 'position') {
          var bAll = U.el('button', '', '显示全部大洲分界线');
          bAll.style.cssText = 'padding:5px 10px;border-radius:8px;border:1.5px solid #93c5fd;background:#fff;cursor:pointer;font-weight:700;font-size:13px;';
          bAll.onclick = function () { selBound = -1; };
          ctrl.appendChild(bAll);
          BOUNDS.forEach(function (bd, i) {
            var b = U.el('button', '', bd.name.split('：')[0]);
            b.style.cssText = 'padding:5px 10px;border-radius:8px;border:1.5px solid ' + bd.color + ';background:#fff;color:' + bd.color + ';cursor:pointer;font-weight:700;font-size:13px;';
            b.onclick = function () { selBound = i; };
            ctrl.appendChild(b);
          });
        } else if (step === 'terrain') {
          var btn = U.el('button', '', showProfile ? '切换：查看地图高低分布' : '切换：查看沿30°N地形剖面');
          btn.style.cssText = 'padding:6px 12px;border-radius:8px;border:none;background:#2563eb;color:#fff;cursor:pointer;font-weight:700;font-size:13px;';
          btn.onclick = function () { showProfile = !showProfile; buildCtrl(); };
          ctrl.appendChild(btn);
        } else if (step === 'rivers') {
          var pb = U.el('button', '', playing ? '⏸ 暂停水流' : '▶ 播放水流');
          pb.style.cssText = 'padding:6px 12px;border-radius:8px;border:none;background:#2563eb;color:#fff;cursor:pointer;font-weight:700;font-size:13px;';
          pb.onclick = function () { playing = !playing; buildCtrl(); };
          ctrl.appendChild(pb);
          ctrl.appendChild(U.el('span', '', '🔵 北冰洋水系 · 🔷 太平洋水系 · 🟢 印度洋水系（均发源于中部高原山地）'));
        } else if (step === 'climate') {
          CLIMATES.forEach(function (cl, i) {
            var b = U.el('button', '', cl.name.replace('气候', ''));
            b.style.cssText = 'padding:4px 9px;border-radius:8px;border:2px solid ' + cl.color + ';cursor:pointer;font-weight:700;font-size:12px;' +
              (i === selClimate ? 'background:' + cl.color + ';color:#fff;' : 'background:#fff;color:#1e293b;');
            b.onclick = function () { selClimate = i; buildCtrl(); };
            ctrl.appendChild(b);
          });
        }
      }

      function drawPoly(ctx, fit, pts, color, lw, dash) {
        ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw;
        if (dash) ctx.setLineDash(dash);
        ctx.beginPath();
        pts.forEach(function (ll, i) { var p = fit.project(ll[0], ll[1]); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
        ctx.stroke(); ctx.restore();
      }

      function draw() {
        var ctx = cObj.ctx, w = cObj.w, h = cObj.h;
        ctx.clearRect(0, 0, w, h);
        var fit = G.geo.fitFlat('world', { x: 8, y: 8, w: w - 16, h: h - 16 }, [25, -10, 175, 78]);

        if (step === 'terrain' && showProfile) {
          // Cross section along 30°N from West to East
          var g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#bae6fd'); g.addColorStop(1, '#f0f9ff');
          ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

          var baseY = h * 0.82;
          // Sea level
          ctx.strokeStyle = '#0284c7'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(20, baseY); ctx.lineTo(w - 20, baseY); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = '#0369a1'; ctx.font = '12px sans-serif'; ctx.fillText('海平面 0m', 24, baseY - 5);

          // Elevation profile points [xRatio, elevM, label]
          var prof = [
            [0.05, 0, '地中海'], [0.14, 100, '美索不达米亚平原'], [0.24, 1500, '伊朗高原'],
            [0.36, 200, '印度河平原'], [0.50, 4800, '青藏高原（世界屋脊）'], [0.56, 8848, '珠穆朗玛峰 8848.86m'],
            [0.67, 1200, '四川盆地/云贵'], [0.80, 100, '长江中下游平原'], [0.92, 0, '太平洋']
          ];
          var maxH = h * 0.62;
          ctx.beginPath(); ctx.moveTo(w * 0.05, baseY);
          for (var i = 0; i < prof.length; i++) {
            var px = w * prof[i][0], py = baseY - (prof[i][1] / 9500) * maxH;
            ctx.lineTo(px, py);
          }
          ctx.lineTo(w * 0.92, baseY); ctx.closePath();
          var lg = ctx.createLinearGradient(0, baseY - maxH, 0, baseY);
          lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.35, '#a16207'); lg.addColorStop(0.75, '#d97706'); lg.addColorStop(1, '#4ade80');
          ctx.fillStyle = lg; ctx.fill();
          ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2; ctx.stroke();

          ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif'; ctx.textAlign = 'center';
          prof.forEach(function (pt, idx) {
            var px = w * pt[0], py = baseY - (pt[1] / 9500) * maxH;
            ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#0f172a';
            var dy = idx === 5 ? -14 : (idx % 2 === 0 ? -12 : 18);
            if (py + dy > h - 10) dy = -12;
            ctx.fillText(pt[2], px, py + dy);
          });
          ctx.fillStyle = '#1e3a8a'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
          ctx.fillText('亚洲沿北纬 30° 地形剖面示意图（西 → 东）', 18, 28);
          cap.textContent = '🏔️ 亚洲地势“中部高、四周低”：中部矗立着青藏高原与帕米尔高原，四周分布着西西伯利亚、华北、恒河等平原。';
        } else {
          ctx.fillStyle = '#c8e7ff'; ctx.fillRect(0, 0, w, h);
          G.geo.drawFlat(ctx, 'world', fit, { land: '#bde4a0', border: 'rgba(50,70,50,0.35)' });

          // Ocean labels
          ctx.fillStyle = '#0369a1'; ctx.font = 'bold 14px "PingFang SC","Microsoft YaHei",sans-serif'; ctx.textAlign = 'center';
          [['北冰洋', 100, 75], ['太平洋', 155, 28], ['印度洋', 76, 4]].forEach(function (o) {
            var p = fit.project(o[1], o[2]); ctx.fillText(o[0], p[0], p[1]);
          });

          if (step === 'position') {
            BOUNDS.forEach(function (bd, i) {
              if (selBound >= 0 && selBound !== i) return;
              drawPoly(ctx, fit, bd.pts, bd.color, 3.5, [7, 5]);
              var mid = bd.pts[Math.floor(bd.pts.length / 2)];
              var mp = fit.project(mid[0], mid[1]);
              ctx.fillStyle = '#fff'; ctx.strokeStyle = bd.color; ctx.lineWidth = 2;
              var tw = ctx.measureText(bd.name.split('：')[0]).width + 14;
              ctx.fillRect(mp[0] - tw / 2, mp[1] - 24, tw, 22); ctx.strokeRect(mp[0] - tw / 2, mp[1] - 24, tw, 22);
              ctx.fillStyle = bd.color; ctx.font = 'bold 12px sans-serif'; ctx.fillText(bd.name.split('：')[0], mp[0], mp[1] - 9);
            });
            cap.textContent = selBound >= 0 ? ('📌 ' + BOUNDS[selBound].name + '：' + BOUNDS[selBound].desc)
              : '🌍 亚洲是面积第一大洲，北临北冰洋、东临太平洋、南临印度洋，跨纬度最广、东西距离最长！点击下方按钮查看三大洲界线。';
          } else if (step === 'terrain') {
            // Highlight central highland plateau
            var qz = fit.project(88, 34);
            var rg = ctx.createRadialGradient(qz[0], qz[1], 8, qz[0], qz[1], Math.min(w, h) * 0.24);
            rg.addColorStop(0, 'rgba(180,83,9,0.75)'); rg.addColorStop(0.6, 'rgba(217,119,6,0.4)'); rg.addColorStop(1, 'rgba(217,119,6,0)');
            ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(qz[0], qz[1], Math.min(w, h) * 0.24, 0, Math.PI * 2); ctx.fill();
            [['青藏高原(高)', 88, 33, '#7c2d12'], ['帕米尔高原', 73, 38, '#7c2d12'], ['西西伯利亚平原', 76, 61, '#15803d'], ['东北/华北平原', 120, 40, '#15803d'], ['恒河平原', 82, 26, '#15803d']].forEach(function (m) {
              var p = fit.project(m[1], m[2]);
              ctx.fillStyle = m[3]; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
              ctx.fillText(m[0], p[0], p[1]);
            });
            cap.textContent = '🏔️ 棕色区域为亚洲中部高大的高原山地，绿色为四周低平的平原，构成“中高周低”的地形格局。';
          } else if (step === 'rivers') {
            // Central highland mark
            var c0 = fit.project(89, 34);
            ctx.fillStyle = 'rgba(217,119,6,0.35)'; ctx.beginPath(); ctx.arc(c0[0], c0[1], 32, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#78350f'; ctx.font = 'bold 12px sans-serif'; ctx.fillText('中部高地', c0[0], c0[1] + 4);

            RIVERS.forEach(function (rv) {
              drawPoly(ctx, fit, rv.pts, rv.color, 3);
              // animated water droplet moving along river
              var prog = (t * 0.008) % 1;
              var seg = prog * (rv.pts.length - 1);
              var si = Math.floor(seg), sf = seg - si;
              var a = rv.pts[si], b = rv.pts[Math.min(rv.pts.length - 1, si + 1)];
              var dp = fit.project(a[0] + (b[0] - a[0]) * sf, a[1] + (b[1] - a[1]) * sf);
              ctx.fillStyle = '#ffffff'; ctx.strokeStyle = rv.color; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.arc(dp[0], dp[1], 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

              var ep = fit.project(rv.pts[rv.pts.length - 1][0], rv.pts[rv.pts.length - 1][1]);
              ctx.fillStyle = '#0f172a'; ctx.font = 'bold 12px sans-serif'; ctx.fillText(rv.name, ep[0], ep[1] - 6);
            });
            cap.textContent = '💧 受“中部高、四周低”地势影响，亚洲大河大多发源于中部高原山地，呈放射状奔流入海！';
          } else if (step === 'climate') {
            CLIMATES.forEach(function (cl, i) {
              var p = fit.project(cl.lonlat[0], cl.lonlat[1]);
              var rad = i === selClimate ? 28 + Math.sin(t * 0.1) * 4 : 16;
              ctx.fillStyle = cl.color + (i === selClimate ? 'cc' : '77');
              ctx.beginPath(); ctx.arc(p[0], p[1], rad, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = '#fff'; ctx.lineWidth = i === selClimate ? 3 : 1.5; ctx.stroke();
              ctx.fillStyle = '#0f172a'; ctx.font = (i === selClimate ? 'bold 13px' : '11px') + ' sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(cl.name.replace('气候', ''), p[0], p[1] + rad + 13);
            });
            var cur = CLIMATES[selClimate];
            cap.textContent = '🌦️ 亚洲气候三大特点：复杂多样、季风气候显著、大陆性气候分布广。当前选中【' + cur.name + '】：' + cur.desc + '。';
          }
        }

        if (playing) t++;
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
