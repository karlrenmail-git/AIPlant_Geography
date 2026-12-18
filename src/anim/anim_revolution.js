(function () {
  var G = window.GEO;
  if (!G || !G.anims) return;

  var FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';
  var STEPS = [
    { id: 'orbit', label: '公转轨道' },
    { id: 'seasons', label: '四季与二分二至' },
    { id: 'direct', label: '太阳直射点' },
    { id: 'daylen', label: '昼夜长短' },
    { id: 'zones', label: '五带划分' }
  ];

  var SPECIAL = [
    { id: 'spring', name: '春分', date: '3月21日前后', day: 80, seasonN: '春季', seasonS: '秋季', sun: '赤道 (0°)', desc: '太阳直射赤道，全球昼夜平分' },
    { id: 'summer', name: '夏至', date: '6月22日前后', day: 173, seasonN: '夏季', seasonS: '冬季', sun: '北回归线 (23.5°N)', desc: '太阳直射北回归线，北半球昼最长、夜最短，北极圈内极昼' },
    { id: 'autumn', name: '秋分', date: '9月23日前后', day: 266, seasonN: '秋季', seasonS: '春季', sun: '赤道 (0°)', desc: '太阳直射赤道，全球昼夜平分' },
    { id: 'winter', name: '冬至', date: '12月22日前后', day: 356, seasonN: '冬季', seasonS: '夏季', sun: '南回归线 (23.5°S)', desc: '太阳直射南回归线，北半球昼最短、夜最长，北极圈内极夜' }
  ];

  var ZONES = [
    { id: 'ncold', name: '北寒带', lat1: 66.5, lat2: 90, color: 'rgba(100,190,255,0.48)', border: '#7dd3fc', range: '66.5°N ~ 90°N（北极圈以北）', direct: '无太阳直射', polar: '有极昼、极夜现象', climate: '终年严寒，冰雪覆盖' },
    { id: 'ntemp', name: '北温带', lat1: 23.5, lat2: 66.5, color: 'rgba(92,214,132,0.44)', border: '#4ade80', range: '23.5°N ~ 66.5°N（北回归线与北极圈之间）', direct: '无太阳直射', polar: '无极昼、极夜现象', climate: '四季分明（我国大部分位于此带）' },
    { id: 'tropic', name: '热带', lat1: -23.5, lat2: 23.5, color: 'rgba(255,140,70,0.46)', border: '#fb923c', range: '23.5°S ~ 23.5°N（南北回归线之间）', direct: '有太阳直射（一年1~2次）', polar: '无极昼、极夜现象', climate: '终年炎热，获得太阳热量最多' },
    { id: 'stemp', name: '南温带', lat1: -66.5, lat2: -23.5, color: 'rgba(92,214,132,0.44)', border: '#4ade80', range: '23.5°S ~ 66.5°S（南回归线与南极圈之间）', direct: '无太阳直射', polar: '无极昼、极夜现象', climate: '四季分明（与北温带季节相反）' },
    { id: 'scold', name: '南寒带', lat1: -90, lat2: -66.5, color: 'rgba(100,190,255,0.48)', border: '#7dd3fc', range: '66.5°S ~ 90°S（南极圈以南）', direct: '无太阳直射', polar: '有极昼、极夜现象', climate: '终年严寒，南极大陆位于此带' }
  ];

  function injectStyle() {
    if (document.getElementById('style-an-rev')) return;
    var s = document.createElement('style');
    s.id = 'style-an-rev';
    s.textContent =
      '.an-rev-root{font-family:' + FONT + ';color:#1e293b;user-select:none;-webkit-user-select:none}' +
      '.an-rev-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}' +
      '.an-rev-tab{border:none;border-radius:999px;padding:6px 13px;font-size:13px;font-weight:600;cursor:pointer;background:#e8f0fe;color:#1d4ed8;transition:all .15s;font-family:inherit}' +
      '.an-rev-tab:hover{background:#d2e3fc}' +
      '.an-rev-tab.active{background:linear-gradient(135deg,#2563eb,#3b82f6);color:#fff;box-shadow:0 2px 8px rgba(37,99,235,.32)}' +
      '.an-rev-stage{position:relative;border-radius:14px;overflow:hidden;background:#0b1530;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}' +
      '.an-rev-cap{margin-top:8px;padding:8px 12px;border-radius:10px;background:#f0f7ff;border:1px solid #cfe4ff;font-size:14px;line-height:1.45;color:#0f294d;display:flex;align-items:center;gap:8px}' +
      '.an-rev-ctrl{margin-top:8px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0}' +
      '.an-rev-btn{border:none;border-radius:8px;padding:6px 12px;font-size:13px;font-weight:600;cursor:pointer;background:#fff;color:#1e293b;border:1px solid #cbd5e1;font-family:inherit;transition:all .15s}' +
      '.an-rev-btn:hover{background:#f1f5f9;border-color:#94a3b8}' +
      '.an-rev-btn.primary{background:#2563eb;color:#fff;border-color:#2563eb}' +
      '.an-rev-btn.primary:hover{background:#1d4ed8}' +
      '.an-rev-btn.active{background:#f59e0b;color:#fff;border-color:#d97706}' +
      '.an-rev-slider-wrap{display:flex;align-items:center;gap:8px;flex:1;min-width:170px}' +
      '.an-rev-slider{flex:1;accent-color:#2563eb;cursor:pointer;height:6px}' +
      '.an-rev-val{font-size:13px;font-weight:700;color:#1d4ed8;min-width:74px;text-align:right;white-space:nowrap}';
    document.head.appendChild(s);
  }

  function dayToTheta(day) {
    // day 80 (Mar 21) -> theta = 0; day 173 (Jun 22) -> PI/2; day 266 -> PI; day 356 -> 3PI/2
    return ((day - 80) / 365) * Math.PI * 2;
  }

  function dayToSunLat(day) {
    return 23.5 * Math.sin(dayToTheta(day));
  }

  function dayToDateStr(day) {
    var d = ((Math.round(day) - 1) % 365 + 365) % 365 + 1;
    var md = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    var m = 0;
    while (m < 11 && d > md[m]) { d -= md[m]; m++; }
    return (m + 1) + '月' + d + '日';
  }

  function dayLengthHours(latDeg, sunLatDeg) {
    var p = latDeg * Math.PI / 180;
    var d = sunLatDeg * Math.PI / 180;
    var x = -Math.tan(p) * Math.tan(d);
    if (x <= -0.992) return 24;
    if (x >= 0.992) return 0;
    return (2 * Math.acos(x) / Math.PI) * 12;
  }

  function getSeasonInfo(day) {
    var d = ((day % 365) + 365) % 365;
    if (d >= 60 && d < 152) return { n: '春季', s: '秋季', color: '#4ade80' };
    if (d >= 152 && d < 244) return { n: '夏季', s: '冬季', color: '#fb923c' };
    if (d >= 244 && d < 335) return { n: '秋季', s: '春季', color: '#facc15' };
    return { n: '冬季', s: '夏季', color: '#60a5fa' };
  }

  function drawStarfield(ctx, w, h, stars) {
    var bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#09142c');
    bg.addColorStop(1, '#122248');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      ctx.fillStyle = 'rgba(255,255,255,' + st.a + ')';
      ctx.beginPath();
      ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSun(ctx, x, y, r, t) {
    ctx.save();
    var glow = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.4);
    glow.addColorStop(0, 'rgba(255,230,110,0.95)');
    glow.addColorStop(0.45, 'rgba(255,170,40,0.4)');
    glow.addColorStop(1, 'rgba(255,140,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();

    // rays
    ctx.strokeStyle = 'rgba(255,220,90,0.55)';
    ctx.lineWidth = 2;
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2 + t * 0.25;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * (r * 1.15), y + Math.sin(a) * (r * 1.15));
      ctx.lineTo(x + Math.cos(a) * (r * 1.52), y + Math.sin(a) * (r * 1.52));
      ctx.stroke();
    }

    var core = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r);
    core.addColorStop(0, '#fff7c2');
    core.addColorStop(0.65, '#ffbe2e');
    core.addColorStop(1, '#f97316');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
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

  function drawPill(ctx, text, x, y, bg, fg, fontSize) {
    ctx.save();
    ctx.font = 'bold ' + (fontSize || 13) + 'px ' + FONT;
    var tw = ctx.measureText(text).width;
    var pw = tw + 14, ph = (fontSize || 13) + 10;
    roundRect(ctx, x - pw / 2, y - ph / 2, pw, ph, ph / 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  G.anims.register('revolution', {
    title: '地球公转',
    create: function (el, opts) {
      opts = opts || {};
      injectStyle();
      el.innerHTML = '';

      var root = G.util.el('div', 'an-rev-root');
      var tabsEl = G.util.el('div', 'an-rev-tabs');
      var stageEl = G.util.el('div', 'an-rev-stage');
      var capEl = G.util.el('div', 'an-rev-cap');
      var ctrlEl = G.util.el('div', 'an-rev-ctrl');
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
        var h = w < 540 ? Math.min(Math.round(w * 1.05), 480) : Math.min(Math.round(w * 0.58), 460);
        var dpr = window.devicePixelRatio || 1;
        canvas.style.height = h + 'px';
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        W = w; H = h;
      }
      resize();

      // deterministic starfield
      var stars = [];
      for (var i = 0; i < 65; i++) {
        var s1 = Math.sin(i * 12.9898) * 43758.5453;
        var s2 = Math.sin(i * 78.233) * 43758.5453;
        stars.push({
          x: s1 - Math.floor(s1),
          y: s2 - Math.floor(s2),
          r: 0.7 + (i % 3) * 0.5,
          a: 0.25 + (i % 5) * 0.14
        });
      }

      var state = {
        step: (opts.step && STEPS.some(function (s) { return s.id === opts.step; })) ? opts.step : 'orbit',
        day: 173, // start at Summer Solstice (June 22) for instant visual impact
        playing: true,
        speed: 1,
        spinLon: 110,
        selectedZone: 'tropic',
        t: 0,
        hitTargets: []
      };

      // Tabs
      var tabBtns = {};
      STEPS.forEach(function (st) {
        var b = G.util.el('button', 'an-rev-tab', st.label);
        b.onclick = function () { setStep(st.id); };
        tabsEl.appendChild(b);
        tabBtns[st.id] = b;
      });

      var playBtn, dateSlider, dateValEl, specialBtns = {}, zoneBtns = {};

      function buildControls() {
        ctrlEl.innerHTML = '';
        specialBtns = {};
        zoneBtns = {};

        if (state.step === 'zones') {
          ZONES.forEach(function (z) {
            var b = G.util.el('button', 'an-rev-btn' + (state.selectedZone === z.id ? ' active' : ''), z.name);
            b.onclick = function () {
              state.selectedZone = z.id;
              updateZoneButtons();
              updateCaption();
            };
            ctrlEl.appendChild(b);
            zoneBtns[z.id] = b;
          });
          return;
        }

        playBtn = G.util.el('button', 'an-rev-btn primary', state.playing ? '⏸ 暂停' : '▶ 播放');
        playBtn.onclick = function () {
          state.playing = !state.playing;
          playBtn.textContent = state.playing ? '⏸ 暂停' : '▶ 播放';
        };
        ctrlEl.appendChild(playBtn);

        SPECIAL.forEach(function (sp) {
          var b = G.util.el('button', 'an-rev-btn', sp.name);
          b.onclick = function () {
            state.day = sp.day;
            state.playing = false;
            playBtn.textContent = '▶ 播放';
            syncControls();
            updateCaption();
          };
          ctrlEl.appendChild(b);
          specialBtns[sp.id] = b;
        });

        var sw = G.util.el('div', 'an-rev-slider-wrap');
        var lbl = G.util.el('span', '', '日期');
        lbl.style.fontSize = '13px';
        lbl.style.fontWeight = '600';
        lbl.style.color = '#475569';
        dateSlider = document.createElement('input');
        dateSlider.type = 'range';
        dateSlider.min = '1';
        dateSlider.max = '365';
        dateSlider.value = String(Math.round(state.day));
        dateSlider.className = 'an-rev-slider';
        dateSlider.oninput = function () {
          state.day = Number(dateSlider.value);
          state.playing = false;
          playBtn.textContent = '▶ 播放';
          syncControls();
          updateCaption();
        };
        dateValEl = G.util.el('span', 'an-rev-val', dayToDateStr(state.day));
        sw.appendChild(lbl);
        sw.appendChild(dateSlider);
        sw.appendChild(dateValEl);
        ctrlEl.appendChild(sw);
      }

      function updateZoneButtons() {
        ZONES.forEach(function (z) {
          if (zoneBtns[z.id]) {
            zoneBtns[z.id].className = 'an-rev-btn' + (state.selectedZone === z.id ? ' active' : '');
          }
        });
      }

      function syncControls() {
        if (dateSlider) dateSlider.value = String(Math.round(((state.day - 1) % 365 + 365) % 365 + 1));
        if (dateValEl) dateValEl.textContent = dayToDateStr(state.day);
        SPECIAL.forEach(function (sp) {
          if (!specialBtns[sp.id]) return;
          var diff = Math.abs(state.day - sp.day);
          if (diff > 180) diff = 365 - diff;
          specialBtns[sp.id].className = 'an-rev-btn' + (diff < 6 ? ' active' : '');
        });
      }

      function updateCaption() {
        var sunLat = dayToSunLat(state.day);
        var latStr = Math.abs(sunLat) < 0.8 ? '赤道 (0°)' : (Math.abs(sunLat).toFixed(1) + '°' + (sunLat > 0 ? 'N' : 'S'));
        var sea = getSeasonInfo(state.day);
        var txt = '';
        if (state.step === 'orbit') {
          txt = '🛰️ 地球自西向东（逆时针）绕太阳公转，周期约 1 年；地轴始终倾斜 66.5° 指向北极星方向。';
        } else if (state.step === 'seasons') {
          txt = '🌸 当前 ' + dayToDateStr(state.day) + '：太阳直射 ' + latStr + '，北半球为' + sea.n + '（南半球为' + sea.s + '）。拖动日期或点二分二至看看！';
        } else if (state.step === 'direct') {
          txt = '☀️ ' + dayToDateStr(state.day) + ' 太阳直射点位于 ' + latStr + '，一年中在南北回归线（23.5°N ~ 23.5°S）之间来回移动。';
        } else if (state.step === 'daylen') {
          var bj = dayLengthHours(40, sunLat);
          var status = Math.abs(bj - 12) < 0.25 ? '全球昼夜平分' : (bj > 12 ? '北半球昼长夜短，北极附近出现极昼' : '北半球昼短夜长，北极附近出现极夜');
          txt = '🌗 ' + dayToDateStr(state.day) + '：' + status + '（北京白昼约 ' + bj.toFixed(1) + ' 小时）。';
        } else {
          var z = ZONES.filter(function (x) { return x.id === state.selectedZone; })[0] || ZONES[2];
          txt = '🌍 ' + z.name + '（' + z.range + '）：' + z.direct + '，' + z.polar + '，' + z.climate + '。';
        }
        capEl.textContent = txt;
      }

      function setStep(stepId) {
        state.step = stepId;
        STEPS.forEach(function (st) {
          tabBtns[st.id].className = 'an-rev-tab' + (st.id === stepId ? ' active' : '');
        });
        if (stepId === 'seasons' || stepId === 'daylen') {
          state.playing = false;
        }
        buildControls();
        syncControls();
        updateCaption();
      }

      // Draw a side-view globe with Sun on the right, tilted by sunLat
      function drawSideGlobe(gx, gy, gr, sunLat, optsSide) {
        optsSide = optsSide || {};
        ctx.save();

        // Sun rays from right
        var rayCount = optsSide.compact ? 5 : 7;
        var rayX1 = gx + gr * 1.72;
        var rayX2 = gx + gr * 1.06;
        for (var i = 0; i < rayCount; i++) {
          var frac = (i / (rayCount - 1)) * 2 - 1;
          var ry = gy + frac * gr * 0.84;
          var isCenter = Math.abs(frac) < 0.01;
          ctx.strokeStyle = isCenter ? '#ff4d4f' : 'rgba(255,220,85,0.65)';
          ctx.lineWidth = isCenter ? 3 : 1.6;
          ctx.beginPath();
          ctx.moveTo(rayX1, ry);
          ctx.lineTo(rayX2, ry);
          ctx.stroke();
          // arrowhead
          ctx.fillStyle = isCenter ? '#ff4d4f' : 'rgba(255,220,85,0.8)';
          ctx.beginPath();
          ctx.moveTo(rayX2 - 2, ry);
          ctx.lineTo(rayX2 + 7, ry - 4);
          ctx.lineTo(rayX2 + 7, ry + 4);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('太阳光', gx + gr * 1.4, gy - gr * 0.94);

        // Tilted globe (north pole tilts right by sunLat)
        var tiltRad = (sunLat * Math.PI) / 180;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(tiltRad);

        // Earth body
        G.geo.drawGlobe(ctx, 0, 0, gr, {
          lon0: state.spinLon,
          lat0: 0,
          graticule: 0,
          equator: false,
          ocean: '#226ec4',
          oceanLight: '#60b8ff',
          land: '#6dc46c',
          shade: null
        });

        // Special latitude chords in rotated frame
        var lats = [
          { deg: 66.5, color: '#7dd3fc', dash: [4, 3], label: '北极圈' },
          { deg: 23.5, color: '#fb923c', dash: [5, 3], label: '北回归线' },
          { deg: 0, color: '#f87171', dash: [], label: '赤道' },
          { deg: -23.5, color: '#fb923c', dash: [5, 3], label: '南回归线' },
          { deg: -66.5, color: '#7dd3fc', dash: [4, 3], label: '南极圈' }
        ];
        lats.forEach(function (lt) {
          var rad = (lt.deg * Math.PI) / 180;
          var y = -gr * Math.sin(rad);
          var hw = gr * Math.cos(rad);
          ctx.save();
          ctx.beginPath();
          ctx.setLineDash(lt.dash);
          ctx.strokeStyle = lt.color;
          ctx.lineWidth = lt.deg === 0 ? 2 : 1.4;
          ctx.moveTo(-hw, y);
          ctx.lineTo(hw, y);
          ctx.stroke();
          ctx.restore();
        });

        // Axis stick
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -gr * 1.24);
        ctx.lineTo(0, gr * 1.24);
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('N', 0, -gr * 1.32);
        ctx.fillText('S', 0, gr * 1.38);

        ctx.restore();

        // Night half shadow (left half of globe)
        ctx.save();
        ctx.beginPath();
        ctx.arc(gx, gy, gr, Math.PI / 2, Math.PI * 1.5, false);
        ctx.closePath();
        ctx.fillStyle = 'rgba(5,12,35,0.58)';
        ctx.fill();
        // Terminator line
        ctx.strokeStyle = '#ffd34d';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(gx, gy - gr);
        ctx.lineTo(gx, gy + gr);
        ctx.stroke();
        ctx.restore();

        // Subsolar glowing dot at rightmost point (gx + gr, gy)
        ctx.fillStyle = '#ff4d4f';
        ctx.beginPath();
        ctx.arc(gx + gr, gy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Day / Night labels
        ctx.font = 'bold 13px ' + FONT;
        ctx.fillStyle = '#93c5fd';
        ctx.textAlign = 'center';
        ctx.fillText('夜半球', gx - gr * 0.48, gy + gr + 22);
        ctx.fillStyle = '#fde047';
        ctx.fillText('昼半球', gx + gr * 0.48, gy + gr + 22);

        if (optsSide.showPolarBadges) {
          if (sunLat > 2) {
            drawPill(ctx, '北极圈极昼', gx + gr * 0.45, gy - gr * 0.96, 'rgba(250,204,21,0.92)', '#1e293b', 12);
            drawPill(ctx, '南极圈极夜', gx - gr * 0.45, gy + gr * 0.96, 'rgba(30,58,138,0.92)', '#e0f2fe', 12);
          } else if (sunLat < -2) {
            drawPill(ctx, '北极圈极夜', gx - gr * 0.45, gy - gr * 0.96, 'rgba(30,58,138,0.92)', '#e0f2fe', 12);
            drawPill(ctx, '南极圈极昼', gx + gr * 0.45, gy + gr * 0.96, 'rgba(250,204,21,0.92)', '#1e293b', 12);
          } else {
            drawPill(ctx, '全球昼夜平分', gx, gy - gr - 26, 'rgba(56,189,248,0.9)', '#0f172a', 12);
          }
        }

        ctx.restore();
      }

      // Draw orbital view in box (bx, by, bw, bh)
      function drawOrbitBox(bx, by, bw, bh, showSeasons) {
        var compact = bw < 480;
        var cx = bx + bw * 0.5;
        var cy = by + bh * (compact ? 0.56 : 0.52);
        var rx = compact ? bw * 0.27 : Math.min(bw * 0.35, bh * 0.60);
        var ry = compact ? bh * 0.27 : Math.min(bh * 0.31, rx * 0.62);

        // Season quadrant arcs
        if (showSeasons) {
          var qCols = ['rgba(74,222,128,0.18)', 'rgba(251,146,60,0.18)', 'rgba(250,204,21,0.18)', 'rgba(96,165,250,0.18)'];
          var qLabels = ['北半球 春', '北半球 夏', '北半球 秋', '北半球 冬'];
          for (var q = 0; q < 4; q++) {
            var a0 = q * Math.PI / 2;
            var a1 = (q + 1) * Math.PI / 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            for (var k = 0; k <= 20; k++) {
              var th = a0 + (a1 - a0) * (k / 20);
              ctx.lineTo(cx - rx * Math.sin(th), cy - ry * Math.cos(th));
            }
            ctx.closePath();
            ctx.fillStyle = qCols[q];
            ctx.fill();

            var mid = a0 + Math.PI / 4;
            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            ctx.font = 'bold 12px ' + FONT;
            ctx.textAlign = 'center';
            ctx.fillText(qLabels[q], cx - rx * 0.62 * Math.sin(mid), cy - ry * 0.62 * Math.cos(mid));
          }
        }

        // Elliptical orbit
        ctx.save();
        ctx.strokeStyle = 'rgba(147,197,253,0.65)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Direction arrows along orbit (counterclockwise)
        [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75].forEach(function (th) {
          var px = cx - rx * Math.sin(th);
          var py = cy - ry * Math.cos(th);
          var dx = -rx * Math.cos(th);
          var dy = ry * Math.sin(th);
          var ang = Math.atan2(dy, dx);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.moveTo(7, 0);
          ctx.lineTo(-5, -4.5);
          ctx.lineTo(-5, 4.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });

        // Sun at center
        drawSun(ctx, cx, cy, Math.max(18, Math.min(28, rx * 0.16)), state.t);

        // Polaris indicator at upper right
        var pxStar = bx + bw - 48, pyStar = by + 26;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(pxStar, pyStar, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'right';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('★ 北极星', pxStar - 8, pyStar + 4);

        // 4 solstice/equinox stations
        SPECIAL.forEach(function (sp) {
          var th = dayToTheta(sp.day);
          var sx = cx - rx * Math.sin(th);
          var sy = cy - ry * Math.cos(th);
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.beginPath();
          ctx.arc(sx, sy, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#93c5fd';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Hit target for clicking
          state.hitTargets.push({ x: sx, y: sy, r: 26, kind: 'special', day: sp.day });

          // Label offset
          var lx = sx, ly = sy;
          if (sp.id === 'spring') { ly -= (compact ? 18 : 22); }
          else if (sp.id === 'autumn') { ly += (compact ? 20 : 26); }
          else if (sp.id === 'summer') { lx -= (compact ? 36 : 42); }
          else if (sp.id === 'winter') { lx += (compact ? 36 : 42); }
          ctx.font = 'bold ' + (compact ? '12px ' : '13px ') + FONT;
          ctx.fillStyle = '#f8fafc';
          ctx.textAlign = 'center';
          ctx.fillText(sp.name, lx, ly);
          ctx.font = '12px ' + FONT;
          ctx.fillStyle = '#93c5fd';
          ctx.fillText(sp.date.replace('前后', ''), lx, ly + 14);
        });

        // Current Earth on orbit
        var theta = dayToTheta(state.day);
        var ex = cx - rx * Math.sin(theta);
        var ey = cy - ry * Math.cos(theta);
        var er = Math.max(15, Math.min(22, rx * 0.12));

        // Tilted axis always pointing upper-right (23.5 deg from vertical)
        var axRad = 23.5 * Math.PI / 180;
        var axDx = Math.sin(axRad) * er * 1.75;
        var axDy = -Math.cos(axRad) * er * 1.75;

        // Dashed line to Polaris direction
        ctx.save();
        ctx.strokeStyle = 'rgba(254,240,138,0.45)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ex + axDx, ey + axDy);
        ctx.lineTo(ex + axDx * 2.1, ey + axDy * 2.1);
        ctx.stroke();
        ctx.restore();

        // Earth body
        ctx.save();
        ctx.beginPath();
        ctx.arc(ex, ey, er, 0, Math.PI * 2);
        var eg = ctx.createRadialGradient(ex - er * 0.3, ey - er * 0.3, 2, ex, ey, er);
        eg.addColorStop(0, '#60c5ff');
        eg.addColorStop(1, '#1d4ed8');
        ctx.fillStyle = eg;
        ctx.fill();
        // simple green continent patch
        ctx.clip();
        ctx.fillStyle = '#6ee777';
        ctx.beginPath();
        ctx.arc(ex - er * 0.25, ey - er * 0.15, er * 0.45, 0, Math.PI * 2);
        ctx.arc(ex + er * 0.35, ey + er * 0.2, er * 0.35, 0, Math.PI * 2);
        ctx.fill();
        // night shadow away from Sun
        var angFromSun = Math.atan2(ey - cy, ex - cx);
        ctx.fillStyle = 'rgba(5,12,35,0.52)';
        ctx.beginPath();
        ctx.arc(ex, ey, er + 1, angFromSun - Math.PI / 2, angFromSun + Math.PI / 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Axis stick
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ex - axDx, ey - axDy);
        ctx.lineTo(ex + axDx, ey + axDy);
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 12px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('N', ex + axDx * 1.18, ey + axDy * 1.18);

        // Info badge top-left
        drawPill(ctx, compact ? '自西向东 · 1年' : '自西向东（逆时针）· 周期 1 年', bx + (compact ? 64 : 112), by + 20, 'rgba(30,64,175,0.85)', '#e0f2fe', compact ? 12 : 13);
        if (!showSeasons) {
          drawPill(ctx, '地轴倾角 66.5°（始终指向北极星）', bx + 128, by + bh - 20, 'rgba(15,23,42,0.82)', '#fde047', 13);
        }
      }

      function renderOrbit() {
        var narrow = W < 540;
        if (narrow) {
          drawOrbitBox(0, 0, W, H, false);
        } else {
          drawOrbitBox(0, 0, W * 0.68, H, false);
          // Right side: Tilt angle close-up card
          var rx = W * 0.69, ry = 18, rw = W * 0.29, rh = H - 36;
          roundRect(ctx, rx, ry, rw, rh, 12);
          ctx.fillStyle = 'rgba(15,23,42,0.68)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(148,163,184,0.3)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = '#f8fafc';
          ctx.font = 'bold 14px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText('地轴倾斜示意图', rx + rw / 2, ry + 26);

          var gx = rx + rw / 2, gy = ry + rh * 0.48, gr = Math.min(rw * 0.32, rh * 0.24);
          // Orbital plane line
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(rx + 18, gy);
          ctx.lineTo(rx + rw - 18, gy);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#7dd3fc';
          ctx.font = '12px ' + FONT;
          ctx.textAlign = 'right';
          ctx.fillText('公转轨道面', rx + rw - 10, gy + 16);
          ctx.textAlign = 'center';

          // Tilted mini globe
          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(23.5 * Math.PI / 180);
          G.geo.drawGlobe(ctx, 0, 0, gr, { lon0: state.spinLon, lat0: 0, graticule: 30, equator: true });
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(0, -gr * 1.45);
          ctx.lineTo(0, gr * 1.45);
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 13px ' + FONT;
          ctx.fillText('北极 N', 4, -gr * 1.54);
          ctx.restore();

          // 66.5 deg arc
          ctx.strokeStyle = '#fb923c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(gx, gy, gr * 0.85, -Math.PI / 2 + 23.5 * Math.PI / 180, 0);
          ctx.stroke();
          ctx.fillStyle = '#fdba74';
          ctx.font = 'bold 13px ' + FONT;
          ctx.fillText('66.5°', gx + gr * 0.95, gy - gr * 0.35);

          ctx.fillStyle = '#cbd5e1';
          ctx.font = '13px ' + FONT;
          ctx.fillText('地轴与轨道面夹角 66.5°', rx + rw / 2, ry + rh - 36);
          ctx.fillText('倾斜方向始终不变', rx + rw / 2, ry + rh - 16);
        }
      }

      function renderSeasons() {
        var sunLat = dayToSunLat(state.day);
        var sea = getSeasonInfo(state.day);
        var narrow = W < 540;
        if (narrow) {
          drawOrbitBox(0, 0, W, H * 0.56, true);
          drawSideGlobe(W * 0.42, H * 0.78, Math.min(W * 0.16, H * 0.15), sunLat, { compact: true });
          ctx.fillStyle = '#f8fafc';
          ctx.font = 'bold 14px ' + FONT;
          ctx.textAlign = 'left';
          ctx.fillText(dayToDateStr(state.day), W * 0.72, H * 0.70);
          ctx.fillStyle = sea.color;
          ctx.fillText('北半球：' + sea.n, W * 0.72, H * 0.78);
          ctx.fillStyle = '#93c5fd';
          ctx.font = '13px ' + FONT;
          ctx.fillText('南半球：' + sea.s, W * 0.72, H * 0.86);
        } else {
          drawOrbitBox(0, 0, W * 0.60, H, true);
          // Right side: side-view globe + info card
          var rx = W * 0.61, ry = 14, rw = W * 0.37, rh = H - 28;
          roundRect(ctx, rx, ry, rw, rh, 12);
          ctx.fillStyle = 'rgba(15,23,42,0.72)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(148,163,184,0.28)';
          ctx.lineWidth = 1;
          ctx.stroke();

          var gr = Math.min(rw * 0.26, rh * 0.27);
          drawSideGlobe(rx + rw * 0.42, ry + rh * 0.44, gr, sunLat, { compact: true });

          // Season info at bottom of panel
          var latTxt = Math.abs(sunLat) < 0.8 ? '赤道 (0°)' : (Math.abs(sunLat).toFixed(1) + '°' + (sunLat > 0 ? 'N' : 'S'));
          drawPill(ctx, dayToDateStr(state.day) + ' · 北半球' + sea.n, rx + rw / 2, ry + 26, sea.color, '#0f172a', 13);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '13px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText('太阳直射：' + latTxt, rx + rw / 2, ry + rh - 36);
          ctx.fillStyle = '#93c5fd';
          ctx.fillText('南半球季节相反：' + sea.s, rx + rw / 2, ry + rh - 16);
        }
      }

      function renderDirect() {
        var sunLat = dayToSunLat(state.day);
        var narrow = W < 540;
        var gx, gy, gr, cx0, cy0, cw, ch;
        if (narrow) {
          gr = Math.min(W * 0.19, H * 0.17);
          gx = W * 0.44; gy = H * 0.27;
          cx0 = 46; cy0 = H * 0.56; cw = W - 64; ch = H * 0.36;
        } else {
          gr = Math.min(W * 0.14, H * 0.29);
          gx = W * 0.20; gy = H * 0.50;
          cx0 = W * 0.51; cy0 = 50; cw = W * 0.45; ch = H - 100;
        }

        drawSideGlobe(gx, gy, gr, sunLat, { compact: narrow });

        // Wave chart panel
        roundRect(ctx, cx0 - 34, cy0 - 26, cw + 46, ch + 58, 12);
        ctx.fillStyle = 'rgba(15,23,42,0.72)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 14px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('太阳直射点回归运动轨迹（点击曲线跳转）', cx0 + cw / 2, cy0 - 8);

        var yTop = cy0 + 18;
        var yMid = cy0 + ch / 2;
        var yBot = cy0 + ch - 18;

        // Horizontal reference lines
        [
          { y: yTop, label: '23.5°N', color: '#fb923c', dash: [4, 3] },
          { y: yMid, label: '0°赤道', color: '#f87171', dash: [] },
          { y: yBot, label: '23.5°S', color: '#fb923c', dash: [4, 3] }
        ].forEach(function (ln) {
          ctx.save();
          ctx.strokeStyle = ln.color;
          ctx.lineWidth = ln.dash.length ? 1.2 : 1.6;
          ctx.setLineDash(ln.dash);
          ctx.beginPath();
          ctx.moveTo(cx0, ln.y);
          ctx.lineTo(cx0 + cw, ln.y);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = ln.color;
          ctx.font = '12px ' + FONT;
          ctx.textAlign = 'right';
          ctx.fillText(ln.label, cx0 - 4, ln.y + 4);
        });

        // Sine wave from 春分 (0) -> 夏至 (0.25) -> 秋分 (0.5) -> 冬至 (0.75) -> 次年春分 (1)
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (var i = 0; i <= 80; i++) {
          var f = i / 80;
          var x = cx0 + f * cw;
          var y = yMid - Math.sin(f * Math.PI * 2) * (yMid - yTop);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // X labels
        var marks = [
          { f: 0, name: '春分', day: 80 },
          { f: 0.25, name: '夏至', day: 173 },
          { f: 0.5, name: '秋分', day: 266 },
          { f: 0.75, name: '冬至', day: 356 },
          { f: 1, name: '春分', day: 80 }
        ];
        marks.forEach(function (m) {
          var mx = cx0 + m.f * cw;
          var my = yMid - Math.sin(m.f * Math.PI * 2) * (yMid - yTop);
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(mx, my, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#cbd5e1';
          ctx.font = '12px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText(m.name, mx, yBot + 22);
        });

        // Current sun marker on wave
        var phase = (((state.day - 80) % 365) + 365) % 365 / 365;
        var sx = cx0 + phase * cw;
        var sy = yMid - (sunLat / 23.5) * (yMid - yTop);
        ctx.fillStyle = '#ff4d4f';
        ctx.beginPath();
        ctx.arc(sx, sy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        var latStr = Math.abs(sunLat) < 0.8 ? '0°' : (Math.abs(sunLat).toFixed(1) + '°' + (sunLat > 0 ? 'N' : 'S'));
        var pillY = sunLat > 12 ? sy + 22 : sy - 20;
        drawPill(ctx, latStr, Math.max(cx0 + 28, Math.min(cx0 + cw - 28, sx)), pillY, '#ef4444', '#fff', 12);

        // Register chart area as interactive target
        state.hitTargets.push({ kind: 'chart', x: cx0, y: cy0, w: cw, h: ch });
      }

      function renderDaylen() {
        var sunLat = dayToSunLat(state.day);
        var narrow = W < 540;
        var gx, gy, gr, px, py, pw, ph;
        if (narrow) {
          gr = Math.min(W * 0.19, H * 0.16);
          gx = W * 0.44; gy = H * 0.28;
          px = 14; py = H * 0.56; pw = W - 28; ph = H * 0.41;
        } else {
          gr = Math.min(W * 0.16, H * 0.31);
          gx = W * 0.25; gy = H * 0.50;
          px = W * 0.50; py = 20; pw = W * 0.47; ph = H - 40;
        }

        drawSideGlobe(gx, gy, gr, sunLat, { compact: narrow, showPolarBadges: true });

        // Daylight bars panel
        roundRect(ctx, px, py, pw, ph, 12);
        ctx.fillStyle = 'rgba(15,23,42,0.74)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 14px ' + FONT;
        ctx.textAlign = 'left';
        ctx.fillText('各地昼夜长短对比（' + dayToDateStr(state.day) + '）', px + 14, py + 24);

        var places = [
          { name: '北极圈 66.5°N', lat: 66.5 },
          { name: '北京 40°N', lat: 40 },
          { name: '赤道 0°', lat: 0 },
          { name: '南纬 40°S', lat: -40 },
          { name: '南极圈 66.5°S', lat: -66.5 }
        ];
        var rowH = (ph - 44) / places.length;
        places.forEach(function (pl, idx) {
          var ry = py + 38 + idx * rowH;
          var hrs = dayLengthHours(pl.lat, sunLat);
          var frac = hrs / 24;
          var labelW = narrow ? 96 : 108;
          var barX = px + 14 + labelW;
          var barW = pw - labelW - 88;
          var barH = Math.min(20, rowH * 0.52);

          ctx.fillStyle = '#e2e8f0';
          ctx.font = '13px ' + FONT;
          ctx.textAlign = 'left';
          ctx.fillText(pl.name, px + 14, ry + barH * 0.72);

          // Night background
          roundRect(ctx, barX, ry, barW, barH, 6);
          ctx.fillStyle = '#1e3a8a';
          ctx.fill();

          // Day portion
          if (frac > 0.01) {
            roundRect(ctx, barX, ry, Math.max(6, barW * frac), barH, 6);
            ctx.fillStyle = '#facc15';
            ctx.fill();
          }

          // 12h midline
          ctx.strokeStyle = 'rgba(255,255,255,0.5)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(barX + barW / 2, ry - 2);
          ctx.lineTo(barX + barW / 2, ry + barH + 2);
          ctx.stroke();

          var tag = hrs >= 23.9 ? '极昼 24h' : (hrs <= 0.1 ? '极夜 0h' : ('昼 ' + hrs.toFixed(1) + 'h'));
          ctx.fillStyle = hrs >= 23.9 ? '#fde047' : (hrs <= 0.1 ? '#93c5fd' : '#f8fafc');
          ctx.font = 'bold 12px ' + FONT;
          ctx.textAlign = 'right';
          ctx.fillText(tag, px + pw - 12, ry + barH * 0.72);
        });
      }

      function renderZones() {
        var narrow = W < 540;
        var gx, gy, gr, cx0, cy0, cw, ch;
        if (narrow) {
          gr = Math.min(W * 0.29, H * 0.24);
          gx = W * 0.5; gy = H * 0.30;
          cx0 = 14; cy0 = H * 0.60; cw = W - 28; ch = H * 0.37;
        } else {
          gr = Math.min(W * 0.18, H * 0.36);
          gx = W * 0.35; gy = H * 0.50;
          cx0 = W * 0.58; cy0 = 28; cw = W * 0.39; ch = H - 56;
        }

        // Base Earth globe
        G.geo.drawGlobe(ctx, gx, gy, gr, {
          lon0: state.spinLon,
          lat0: 0,
          graticule: 0,
          equator: false,
          ocean: '#226ec4',
          oceanLight: '#58b4ff',
          land: '#74c673'
        });

        // Overlay 5 thermal bands clipped to sphere
        ctx.save();
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.clip();

        ZONES.forEach(function (z) {
          var y1 = gy - gr * Math.sin(z.lat2 * Math.PI / 180);
          var y2 = gy - gr * Math.sin(z.lat1 * Math.PI / 180);
          var isSel = state.selectedZone === z.id;
          ctx.fillStyle = z.color;
          ctx.globalAlpha = isSel ? 0.92 : 0.45;
          ctx.fillRect(gx - gr, y1, gr * 2, y2 - y1);
          ctx.globalAlpha = 1;

          // Band label inside globe
          var midY = (y1 + y2) / 2;
          ctx.fillStyle = isSel ? '#fff' : 'rgba(255,255,255,0.88)';
          ctx.font = (isSel ? 'bold 15px ' : 'bold 13px ') + FONT;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(z.name, gx, midY);

          state.hitTargets.push({ kind: 'zone', id: z.id, x: gx - gr, y: y1, w: gr * 2, h: y2 - y1 });
        });

        // Key latitude boundaries
        var bounds = [
          { lat: 66.5, label: '北极圈 66.5°N', color: '#7dd3fc' },
          { lat: 23.5, label: '北回归线 23.5°N', color: '#fdba74' },
          { lat: 0, label: '赤道 0°', color: '#fca5a5' },
          { lat: -23.5, label: '南回归线 23.5°S', color: '#fdba74' },
          { lat: -66.5, label: '南极圈 66.5°S', color: '#7dd3fc' }
        ];
        bounds.forEach(function (b) {
          var y = gy - gr * Math.sin(b.lat * Math.PI / 180);
          ctx.strokeStyle = b.color;
          ctx.lineWidth = b.lat === 0 ? 1.8 : 2;
          ctx.setLineDash(b.lat === 0 ? [] : [5, 4]);
          ctx.beginPath();
          ctx.moveTo(gx - gr, y);
          ctx.lineTo(gx + gr, y);
          ctx.stroke();
        });
        ctx.setLineDash([]);
        ctx.restore();

        // Rim
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Boundary callout labels on left of globe (when wide enough)
        if (!narrow) {
          [
            { lat: 66.5, txt: '北极圈 66.5°N', color: '#7dd3fc' },
            { lat: 23.5, txt: '北回归线 23.5°N', color: '#fdba74' },
            { lat: -23.5, txt: '南回归线 23.5°S', color: '#fdba74' },
            { lat: -66.5, txt: '南极圈 66.5°S', color: '#7dd3fc' }
          ].forEach(function (b) {
            var y = gy - gr * Math.sin(b.lat * Math.PI / 180);
            ctx.fillStyle = b.color;
            ctx.font = '12px ' + FONT;
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(b.txt, gx - gr - 8, y);
          });
        }

        // Info card for selected zone
        var sel = ZONES.filter(function (z) { return z.id === state.selectedZone; })[0] || ZONES[2];
        roundRect(ctx, cx0, cy0, cw, ch, 14);
        ctx.fillStyle = 'rgba(15,23,42,0.78)';
        ctx.fill();
        ctx.strokeStyle = sel.border;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = sel.border;
        ctx.font = 'bold 18px ' + FONT;
        ctx.fillText('📍 ' + sel.name, cx0 + 16, cy0 + 34);

        var rows = [
          { k: '纬度范围', v: sel.range },
          { k: '太阳直射', v: sel.direct },
          { k: '极昼极夜', v: sel.polar },
          { k: '气候特点', v: sel.climate }
        ];
        var lh = Math.min(34, (ch - 52) / rows.length);
        rows.forEach(function (r, idx) {
          var ry = cy0 + 62 + idx * lh;
          ctx.fillStyle = '#94a3b8';
          ctx.font = 'bold 13px ' + FONT;
          ctx.fillText(r.k + '：', cx0 + 16, ry);
          ctx.fillStyle = '#f8fafc';
          ctx.font = '13px ' + FONT;
          ctx.fillText(r.v, cx0 + 84, ry);
        });
      }

      function render() {
        state.hitTargets = [];
        drawStarfield(ctx, W, H, stars);
        if (state.step === 'orbit') renderOrbit();
        else if (state.step === 'seasons') renderSeasons();
        else if (state.step === 'direct') renderDirect();
        else if (state.step === 'daylen') renderDaylen();
        else renderZones();
      }

      function onPointerDown(e) {
        var rect = canvas.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        for (var i = 0; i < state.hitTargets.length; i++) {
          var h = state.hitTargets[i];
          if (h.kind === 'special' && Math.hypot(x - h.x, y - h.y) <= h.r) {
            state.day = h.day;
            state.playing = false;
            if (playBtn) playBtn.textContent = '▶ 播放';
            syncControls();
            updateCaption();
            return;
          }
          if (h.kind === 'chart' && x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
            var frac = G.util.clamp((x - h.x) / h.w, 0, 1);
            state.day = ((80 + frac * 365 - 1) % 365) + 1;
            state.playing = false;
            if (playBtn) playBtn.textContent = '▶ 播放';
            syncControls();
            updateCaption();
            return;
          }
          if (h.kind === 'zone' && x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
            state.selectedZone = h.id;
            updateZoneButtons();
            updateCaption();
            return;
          }
        }
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('resize', resize);

      var rafId = 0;
      var lastTs = 0;
      function loop(ts) {
        var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
        lastTs = ts;
        state.t += dt;
        state.spinLon = (state.spinLon + dt * 18) % 360;
        if (state.playing && state.step !== 'zones') {
          state.day = ((state.day + dt * 32 * state.speed - 1) % 365) + 1;
          syncControls();
          updateCaption();
        }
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
