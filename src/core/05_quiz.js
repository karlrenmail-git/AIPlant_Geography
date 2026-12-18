(function () {
  var G = window.GEO = window.GEO || {};
  var U = G.util;

  var BOSS_THEMES = [
    { name: '迷雾指南怪', emoji: '🧭', color: '#3b82f6' },
    { name: '时空旋风龙', emoji: '🌀', color: '#8b5cf6' },
    { name: '板块巨岩兽', emoji: '🌋', color: '#ef4444' },
    { name: '季风雷霆鹰', emoji: '⛈️', color: '#0ea5e9' },
    { name: '冰雪极地王', emoji: '🐻‍❄️', color: '#06b6d4' },
    { name: '黄土沙尘魔', emoji: '🏜️', color: '#d97706' },
    { name: '长江水龙王', emoji: '🐉', color: '#10b981' },
    { name: '山河守护神', emoji: '🏔️', color: '#6366f1' }
  ];

  function confettiBurst(parent) {
    var colors = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff', '#ff9f1c'];
    var box = U.el('div', 'confetti-layer');
    parent.appendChild(box);
    for (var i = 0; i < 24; i++) {
      var p = U.el('span', 'confetti-p');
      p.style.background = colors[i % colors.length];
      p.style.left = (25 + Math.random() * 50) + '%';
      p.style.setProperty('--dx', ((Math.random() - 0.5) * 260) + 'px');
      p.style.setProperty('--dy', (-80 - Math.random() * 140) + 'px');
      p.style.setProperty('--rot', (Math.random() * 540 - 270) + 'deg');
      box.appendChild(p);
    }
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 1100);
  }

  function questionSpeechText(q) {
    var parts = [q.q];
    var letters = ['A', 'B', 'C', 'D', 'E'];
    if ((q.type === 'choice' || q.type === 'multi') && q.options) {
      q.options.forEach(function (o, i) { parts.push('选项' + (letters[i] || (i + 1)) + '，' + o); });
    } else if (q.type === 'tf') {
      parts.push('请判断是对还是错。');
    } else if (q.type === 'fill' && q.pool) {
      parts.push('可选词块有：' + q.pool.join('，'));
    } else if (q.type === 'sort' && q.buckets) {
      parts.push('请把卡片分到以下盒子里：' + q.buckets.join('，'));
    } else if (q.type === 'order' && q.items) {
      parts.push('请把这些项目按要求排好顺序。');
    } else if (q.type === 'match' && q.pairs) {
      parts.push('请把左边和右边对应的卡片连起来。');
    } else if (q.type === 'map') {
      parts.push('请在地图上点出正确位置。');
    }
    return parts.join('。');
  }

  // Renders one question inside `host` and calls `onResult(isRight)` once answered.
  function renderQuestion(host, q, onResult) {
    host.innerHTML = '';

    var tagMap = {
      choice: '🎯 精准选择', multi: '✨ 多项挑战', tf: '⚖️ 真假判官',
      fill: '🧩 词块填空', match: '🔗 闪电连线', sort: '📦 分类传送带',
      order: '📶 排兵布阵', map: '🗺️ 地图寻宝'
    };
    var qTop = U.el('div', 'q-top-row');
    qTop.appendChild(U.el('div', 'q-type-badge', tagMap[q.type] || '❓ 地理挑战'));
    if (G.tts && G.tts.supported()) {
      qTop.appendChild(G.tts.makeBtn(function () { return questionSpeechText(q); }, '🔊 朗读题目'));
    }
    host.appendChild(qTop);
    host.appendChild(U.el('div', 'q-stem', U.esc(q.q)));

    // Optional visual aids: showMap / chart / svg
    if (q.showMap) {
      var sm = U.el('div', 'q-visual'); host.appendChild(sm);
      G.widgets.renderShowMap(sm, q.showMap);
    }
    if (q.chart) {
      var ch = U.el('div', 'q-visual'); host.appendChild(ch);
      G.widgets.renderChart(ch, q.chart);
    }
    if (q.svg) {
      var sv = U.el('div', 'q-visual q-svg-box', q.svg); host.appendChild(sv);
    }

    var body = U.el('div', 'q-body');
    host.appendChild(body);
    var done = false;
    function finish(ok) {
      if (done) return;
      done = true;
      onResult(ok);
    }

    // ---- 1. Single Choice ----
    if (q.type === 'choice') {
      var letters = ['A', 'B', 'C', 'D'];
      var grid = U.el('div', 'q-options');
      body.appendChild(grid);
      q.options.forEach(function (opt, idx) {
        var btn = U.el('button', 'q-opt-btn', '<span class="opt-key">' + letters[idx] + '</span><span class="opt-txt">' + U.esc(opt) + '</span>');
        btn.onclick = function () {
          if (done) return;
          var ok = idx === q.answer;
          btn.classList.add(ok ? 'is-right' : 'is-wrong');
          if (!ok && grid.children[q.answer]) grid.children[q.answer].classList.add('is-right');
          finish(ok);
        };
        grid.appendChild(btn);
      });
    }

    // ---- 2. Multi Choice ----
    else if (q.type === 'multi') {
      var letters2 = ['A', 'B', 'C', 'D', 'E'];
      var sel = {};
      var grid2 = U.el('div', 'q-options');
      body.appendChild(grid2);
      q.options.forEach(function (opt, idx) {
        var btn = U.el('button', 'q-opt-btn', '<span class="opt-key">' + letters2[idx] + '</span><span class="opt-txt">' + U.esc(opt) + '</span>');
        btn.onclick = function () {
          if (done) return;
          G.sfx.click();
          sel[idx] = !sel[idx];
          btn.classList.toggle('is-selected', !!sel[idx]);
        };
        grid2.appendChild(btn);
      });
      var sub = U.el('button', 'btn btn-primary q-submit', '确认提交 ✨');
      sub.onclick = function () {
        if (done) return;
        var picked = Object.keys(sel).filter(function (k) { return sel[k]; }).map(Number).sort();
        var ans = q.answer.slice().sort();
        var ok = picked.length === ans.length && picked.every(function (v, i) { return v === ans[i]; });
        q.options.forEach(function (_, i) {
          var b = grid2.children[i];
          if (ans.indexOf(i) >= 0) b.classList.add('is-right');
          else if (sel[i]) b.classList.add('is-wrong');
        });
        sub.disabled = true;
        finish(ok);
      };
      body.appendChild(sub);
    }

    // ---- 3. True / False ----
    else if (q.type === 'tf') {
      var row = U.el('div', 'q-tf-row');
      body.appendChild(row);
      [['✅ 对（正确）', true], ['❌ 错（错误）', false]].forEach(function (pair) {
        var btn = U.el('button', 'q-tf-btn', pair[0]);
        btn.onclick = function () {
          if (done) return;
          var ok = pair[1] === q.answer;
          btn.classList.add(ok ? 'is-right' : 'is-wrong');
          if (!ok) row.children[q.answer ? 0 : 1].classList.add('is-right');
          finish(ok);
        };
        row.appendChild(btn);
      });
    }

    // ---- 4. Fill in the blanks with clickable word tiles ----
    else if (q.type === 'fill') {
      // Replace stem with interactive blanks
      var stemEl = host.querySelector('.q-stem');
      var parts = q.q.split('___');
      var filled = new Array(q.answers.length).fill(null); // stores pool index
      var pool = U.shuffle(q.pool.map(function (w, i) { return { w: w, i: i }; }));

      function redrawFill() {
        stemEl.innerHTML = '';
        for (var i = 0; i < parts.length; i++) {
          stemEl.appendChild(document.createTextNode(parts[i]));
          if (i < filled.length) {
            (function (slotIdx) {
              var pIdx = filled[slotIdx];
              var sp = U.el('button', 'fill-blank' + (pIdx !== null ? ' has-val' : ''), pIdx !== null ? U.esc(pool[pIdx].w) : '　？　');
              sp.onclick = function () {
                if (done || pIdx === null) return;
                G.sfx.click();
                filled[slotIdx] = null;
                redrawFill();
              };
              stemEl.appendChild(sp);
            })(i);
          }
        }
        poolBox.innerHTML = '';
        pool.forEach(function (item, idx) {
          var used = filled.indexOf(idx) >= 0;
          var chip = U.el('button', 'fill-chip' + (used ? ' is-used' : ''), U.esc(item.w));
          chip.disabled = used || done;
          chip.onclick = function () {
            if (done) return;
            var empty = filled.indexOf(null);
            if (empty < 0) return;
            G.sfx.click();
            filled[empty] = idx;
            redrawFill();
          };
          poolBox.appendChild(chip);
        });
        subFill.disabled = filled.indexOf(null) >= 0 || done;
      }

      var poolBox = U.el('div', 'fill-pool');
      body.appendChild(poolBox);
      var subFill = U.el('button', 'btn btn-primary q-submit', '放好啦，检查一下！');
      subFill.onclick = function () {
        if (done || filled.indexOf(null) >= 0) return;
        var ok = true;
        var blanks = stemEl.querySelectorAll('.fill-blank');
        for (var i = 0; i < q.answers.length; i++) {
          var val = pool[filled[i]].w;
          if (val === q.answers[i]) blanks[i].classList.add('is-right');
          else { blanks[i].classList.add('is-wrong'); blanks[i].textContent = val + ' → ' + q.answers[i]; ok = false; }
        }
        subFill.disabled = true;
        finish(ok);
      };
      body.appendChild(subFill);
      redrawFill();
    }

    // ---- 5. Match pairs ----
    else if (q.type === 'match') {
      var lefts = q.pairs.map(function (p, i) { return { txt: p[0], id: i }; });
      var rights = U.shuffle(q.pairs.map(function (p, i) { return { txt: p[1], id: i }; }));
      var selL = null, matched = {}, wrongCount = 0;
      var cols = U.el('div', 'match-cols');
      var colL = U.el('div', 'match-col'), colR = U.el('div', 'match-col');
      cols.appendChild(colL); cols.appendChild(colR);
      body.appendChild(cols);
      var colors = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

      function redrawMatch() {
        colL.innerHTML = ''; colR.innerHTML = '';
        lefts.forEach(function (it) {
          var b = U.el('button', 'match-card', U.esc(it.txt));
          if (matched[it.id]) { b.classList.add('is-matched'); b.style.borderColor = colors[it.id % colors.length]; b.style.background = colors[it.id % colors.length] + '18'; }
          else if (selL === it.id) b.classList.add('is-selected');
          b.onclick = function () {
            if (done || matched[it.id]) return;
            G.sfx.click();
            selL = (selL === it.id) ? null : it.id;
            redrawMatch();
          };
          colL.appendChild(b);
        });
        rights.forEach(function (it) {
          var b = U.el('button', 'match-card', U.esc(it.txt));
          if (matched[it.id]) { b.classList.add('is-matched'); b.style.borderColor = colors[it.id % colors.length]; b.style.background = colors[it.id % colors.length] + '18'; }
          b.onclick = function () {
            if (done || matched[it.id] || selL === null) return;
            if (selL === it.id) {
              G.sfx.flip();
              matched[it.id] = true;
              selL = null;
              redrawMatch();
              if (Object.keys(matched).length === q.pairs.length) {
                finish(wrongCount <= 1);
              }
            } else {
              G.sfx.wrong();
              wrongCount++;
              b.classList.add('is-wrong-flash');
              setTimeout(function () { b.classList.remove('is-wrong-flash'); }, 450);
            }
          };
          colR.appendChild(b);
        });
      }
      redrawMatch();
    }

    // ---- 6. Sort into buckets ----
    else if (q.type === 'sort') {
      var queue = U.shuffle(q.items.map(function (it, i) { return { txt: it[0], bucket: it[1], i: i }; }));
      var idx = 0, mistakes = 0;
      var cardStage = U.el('div', 'sort-stage');
      var bucketRow = U.el('div', 'sort-buckets');
      body.appendChild(cardStage);
      body.appendChild(bucketRow);

      var bucketBoxes = q.buckets.map(function (name, bIdx) {
        var b = U.el('button', 'sort-bucket', '<div class="sb-name">📦 ' + U.esc(name) + '</div><div class="sb-items"></div>');
        b.onclick = function () {
          if (done || idx >= queue.length) return;
          var cur = queue[idx];
          if (cur.bucket === bIdx) {
            G.sfx.flip();
            b.querySelector('.sb-items').appendChild(U.el('span', 'sb-chip', U.esc(cur.txt)));
            idx++;
            renderCur();
            if (idx >= queue.length) finish(mistakes <= 1);
          } else {
            G.sfx.wrong();
            mistakes++;
            b.classList.add('is-wrong-flash');
            setTimeout(function () { b.classList.remove('is-wrong-flash'); }, 450);
          }
        };
        bucketRow.appendChild(b);
        return b;
      });

      function renderCur() {
        if (idx >= queue.length) {
          cardStage.innerHTML = '<div class="sort-done">🎉 全部分拣完成！</div>';
          return;
        }
        cardStage.innerHTML = '<div class="sort-progress">还剩 ' + (queue.length - idx) + ' 个，点击下方对应盒子分类：</div>' +
          '<div class="sort-card">' + U.esc(queue[idx].txt) + '</div>';
      }
      renderCur();
    }

    // ---- 7. Order (arrange items) ----
    else if (q.type === 'order') {
      var arr = U.shuffle(q.items.slice());
      // Ensure not already in exact order
      if (arr.every(function (v, i) { return v === q.items[i]; }) && arr.length > 1) {
        var t = arr[0]; arr[0] = arr[1]; arr[1] = t;
      }
      var list = U.el('div', 'order-list');
      body.appendChild(list);

      function redrawOrder() {
        list.innerHTML = '';
        arr.forEach(function (txt, i) {
          var row = U.el('div', 'order-item');
          row.appendChild(U.el('span', 'order-num', String(i + 1)));
          row.appendChild(U.el('span', 'order-txt', U.esc(txt)));
          var acts = U.el('span', 'order-acts');
          var up = U.el('button', 'order-mv', '⬆️');
          up.disabled = done || i === 0;
          up.onclick = function () { G.sfx.click(); var tmp = arr[i - 1]; arr[i - 1] = arr[i]; arr[i] = tmp; redrawOrder(); };
          var dn = U.el('button', 'order-mv', '⬇️');
          dn.disabled = done || i === arr.length - 1;
          dn.onclick = function () { G.sfx.click(); var tmp = arr[i + 1]; arr[i + 1] = arr[i]; arr[i] = tmp; redrawOrder(); };
          acts.appendChild(up); acts.appendChild(dn);
          row.appendChild(acts);
          list.appendChild(row);
        });
      }
      redrawOrder();

      var subOrd = U.el('button', 'btn btn-primary q-submit', '排好顺序啦！');
      subOrd.onclick = function () {
        if (done) return;
        var ok = arr.every(function (v, i) { return v === q.items[i]; });
        for (var i = 0; i < arr.length; i++) {
          list.children[i].classList.add(arr[i] === q.items[i] ? 'is-right' : 'is-wrong');
        }
        if (!ok) {
          body.appendChild(U.el('div', 'order-ans', '正确顺序：' + q.items.map(U.esc).join(' → ')));
        }
        subOrd.disabled = true;
        finish(ok);
      };
      body.appendChild(subOrd);
    }

    // ---- 8. Interactive Map ----
    else if (q.type === 'map') {
      var mapBox = U.el('div', 'q-map-box');
      body.appendChild(mapBox);
      G.widgets.renderInteractiveMap(mapBox, q, function (ok) { finish(ok); });
    }
  }

  // ---- Main Quiz / Boss Runner ----
  // opts: { mode: 'lesson'|'boss'|'review', title, items: [{q, lessonId, qIndex}], unitId, lessonId, onExit, onComplete }
  G.quiz = {
    run: function (el, opts) {
      el.innerHTML = '';
      var items = opts.items || [];
      var idx = 0, right = 0, combo = 0, maxCombo = 0, earnedCoins = 0, earnedXp = 0;
      var isBoss = opts.mode === 'boss';
      var bossMaxHp = items.length;
      var bossHp = bossMaxHp;
      var playerHp = isBoss ? 4 : 99;
      var bossTheme = BOSS_THEMES[Math.abs(String(opts.unitId || '').split('').reduce(function (a, c) { return a + c.charCodeAt(0); }, 0)) % BOSS_THEMES.length];

      var wrap = U.el('div', 'quiz-shell' + (isBoss ? ' is-boss' : ''));
      el.appendChild(wrap);

      // Top HUD
      var hud = U.el('div', 'quiz-hud');
      wrap.appendChild(hud);
      var backBtn = U.el('button', 'btn btn-ghost btn-sm', '← 返回');
      backBtn.onclick = function () { G.sfx.click(); if (G.tts) G.tts.stop(); if (opts.onExit) opts.onExit(); };
      var progWrap = U.el('div', 'quiz-prog-wrap');
      var progBar = U.el('div', 'quiz-prog-bar');
      var progFill = U.el('div', 'quiz-prog-fill');
      progBar.appendChild(progFill);
      var progTxt = U.el('div', 'quiz-prog-txt');
      progWrap.appendChild(progBar); progWrap.appendChild(progTxt);
      var statPill = U.el('div', 'quiz-stat-pill');
      hud.appendChild(backBtn); hud.appendChild(progWrap); hud.appendChild(statPill);

      // Boss Banner
      var bossBanner = null;
      if (isBoss) {
        bossBanner = U.el('div', 'boss-banner');
        bossBanner.style.borderColor = bossTheme.color;
        wrap.appendChild(bossBanner);
      }

      var cardHost = U.el('div', 'quiz-card');
      var feedback = U.el('div', 'quiz-feedback hidden');
      wrap.appendChild(cardHost);
      wrap.appendChild(feedback);

      function updateHud() {
        var pct = Math.round((idx / Math.max(1, items.length)) * 100);
        progFill.style.width = pct + '%';
        progTxt.textContent = (opts.title || '闯关') + ' · 第 ' + Math.min(idx + 1, items.length) + ' / ' + items.length + ' 题';
        statPill.innerHTML = (combo >= 2 ? '<span class="combo-tag">🔥 ' + combo + '连击</span> ' : '') + '💰 +' + earnedCoins;
        if (bossBanner) {
          var hearts = '';
          for (var h = 0; h < 4; h++) hearts += h < playerHp ? '❤️' : '🖤';
          var hpPct = Math.max(0, Math.round((bossHp / bossMaxHp) * 100));
          bossBanner.innerHTML =
            '<div class="boss-avatar">' + bossTheme.emoji + '</div>' +
            '<div class="boss-info">' +
              '<div class="boss-name">' + bossTheme.name + ' <span class="boss-hp-txt">HP ' + bossHp + '/' + bossMaxHp + '</span></div>' +
              '<div class="boss-hp-bar"><div class="boss-hp-fill" style="width:' + hpPct + '%;background:' + bossTheme.color + '"></div></div>' +
            '</div>' +
            '<div class="player-hearts">' + hearts + '</div>';
        }
      }

      function showNext() {
        if (G.tts) G.tts.stop();
        feedback.className = 'quiz-feedback hidden';
        feedback.innerHTML = '';
        if (idx >= items.length || (isBoss && (bossHp <= 0 || playerHp <= 0))) {
          showSummary();
          return;
        }
        updateHud();
        var item = items[idx];
        renderQuestion(cardHost, item.q, function (ok) {
          if (ok) {
            right++; combo++; if (combo > maxCombo) maxCombo = combo;
            var coinGain = 6 + Math.min(combo, 5) * 2;
            var xpGain = 12 + Math.min(combo, 5) * 3;
            earnedCoins += coinGain; earnedXp += xpGain;
            if (isBoss) {
              bossHp = Math.max(0, bossHp - 1);
              G.sfx.hit();
              if (bossBanner) { bossBanner.classList.add('shake'); setTimeout(function () { bossBanner.classList.remove('shake'); }, 400); }
            } else {
              G.sfx.correct(combo);
            }
            confettiBurst(wrap);
          } else {
            combo = 0;
            if (isBoss) playerHp = Math.max(0, playerHp - 1);
            G.sfx.wrong();
          }
          G.store.recordAnswer(item.q.k, ok, item.lessonId, item.qIndex, combo);
          updateHud();

          var expText = item.q.explain || '记住这个知识点，下次一定秒杀！';
          feedback.className = 'quiz-feedback ' + (ok ? 'fb-right' : 'fb-wrong');
          feedback.innerHTML =
            '<div class="fb-head">' + (ok ? '🎉 太棒了！答对了！' + (combo >= 3 ? '（🔥 ' + combo + '连击！）' : '') : '💡 差一点点，看看解析吧！') + '</div>' +
            '<div class="fb-exp">' + U.esc(expText) + '</div>';
          var fbActs = U.el('div', 'fb-acts');
          if (G.tts && G.tts.supported()) {
            fbActs.appendChild(G.tts.makeBtn(expText, '🔊 朗读解析'));
          }
          var nextBtn = U.el('button', 'btn btn-primary', (idx + 1 >= items.length || (isBoss && (bossHp <= 0 || playerHp <= 0))) ? '查看战果 🏆' : '下一题 →');
          nextBtn.onclick = function () { G.sfx.click(); if (G.tts) G.tts.stop(); idx++; showNext(); };
          fbActs.appendChild(nextBtn);
          feedback.appendChild(fbActs);
          feedback.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      }

      function showSummary() {
        var acc = Math.round((right / Math.max(1, items.length)) * 100);
        var stars = acc >= 90 ? 3 : acc >= 70 ? 2 : acc >= 40 ? 1 : 0;
        var bossWon = isBoss && playerHp > 0 && right >= Math.ceil(items.length * 0.7);
        if (isBoss && bossWon) {
          earnedCoins += 50; earnedXp += 80;
          G.store.recordBossWin(opts.unitId, playerHp);
        } else if (opts.mode === 'lesson' && opts.lessonId) {
          G.store.setLessonStars(opts.lessonId, stars);
        }
        var rw = G.store.addReward(earnedXp, earnedCoins);
        if (rw.leveledUp) G.sfx.levelUp(); else G.sfx.win();

        var starHtml = '';
        for (var s = 0; s < 3; s++) starHtml += s < stars ? '⭐' : '☆';

        cardHost.innerHTML =
          '<div class="summary-box">' +
            '<div class="sum-emoji">' + (isBoss ? (bossWon ? '🏆' : '🛡️') : (stars >= 2 ? '🎉' : '💪')) + '</div>' +
            '<h2 class="sum-title">' + (isBoss ? (bossWon ? '成功击败 ' + bossTheme.name + '！' : '差一点就打赢了，再挑战一次！') : (stars === 3 ? '完美通关！地理小达人！' : stars >= 2 ? '闯关成功！表现很棒！' : '完成练习！再练一次冲三星！')) + '</h2>' +
            (!isBoss ? '<div class="sum-stars">' + starHtml + '</div>' : '') +
            '<div class="sum-stats">' +
              '<div><span>答对题数</span><strong>' + right + ' / ' + items.length + ' (' + acc + '%)</strong></div>' +
              '<div><span>最高连击</span><strong>🔥 ' + maxCombo + '</strong></div>' +
              '<div><span>获得奖励</span><strong>💰 +' + earnedCoins + ' · ✨ +' + earnedXp + ' XP</strong></div>' +
            '</div>' +
            (rw.leveledUp ? '<div class="sum-lvup">🎊 恭喜升级！当前等级 Lv.' + rw.level + '！</div>' : '') +
            '<div class="sum-actions"></div>' +
          '</div>';
        feedback.className = 'quiz-feedback hidden';
        confettiBurst(wrap);

        var acts = cardHost.querySelector('.sum-actions');
        var retry = U.el('button', 'btn btn-secondary', '🔄 再玩一次');
        retry.onclick = function () { G.sfx.click(); if (opts.onRetry) opts.onRetry(); else G.quiz.run(el, opts); };
        var back = U.el('button', 'btn btn-primary', opts.mode === 'lesson' ? '继续下一步 →' : '返回冒险地图 🗺️');
        back.onclick = function () { G.sfx.click(); if (opts.onComplete) opts.onComplete({ stars: stars, acc: acc, bossWon: bossWon }); else if (opts.onExit) opts.onExit(); };
        acts.appendChild(retry); acts.appendChild(back);
      }

      if (!items.length) {
        cardHost.innerHTML = '<div class="summary-box"><div class="sum-emoji">✨</div><h2>太棒了！目前没有需要复习的题目！</h2></div>';
        return;
      }
      showNext();
    },

    // ---- Bonus Arcade Mini-Game: Map Speedrun (极速找地图) ----
    runMapArcade: function (el, onExit) {
      el.innerHTML = '';
      var mode = 'china'; // 'china' or 'world'
      var WORLD_PICKS = ['CHN', 'JPN', 'IND', 'RUS', 'USA', 'BRA', 'AUS', 'GBR', 'FRA', 'DEU', 'EGY', 'ZAF', 'CAN', 'MEX', 'ARG', 'SAU', 'IDN', 'THA', 'VNM', 'ITA', 'ESP', 'TUR', 'KOR', 'NZL'];
      var score = 0, round = 0, totalRounds = 10, streak = 0;

      var wrap = U.el('div', 'quiz-shell');
      el.appendChild(wrap);

      function startMenu() {
        wrap.innerHTML =
          '<div class="arcade-menu">' +
            '<button class="btn btn-ghost btn-sm" id="arc-back">← 返回首页</button>' +
            '<div class="sum-emoji">🗺️</div>' +
            '<h2>极速找地图大挑战</h2>' +
            '<p>每局 10 题，在地图上快速精准找出中国省份或世界各国，赢取大量金币！最高纪录：<b>' + G.store.get().mapBest + ' 分</b></p>' +
            '<div class="arcade-btns">' +
              '<button class="btn btn-primary btn-lg" id="arc-china">🇨🇳 挑战中国 34 省市</button>' +
              '<button class="btn btn-secondary btn-lg" id="arc-world">🌍 挑战世界主要国家</button>' +
            '</div>' +
          '</div>';
        wrap.querySelector('#arc-back').onclick = function () { G.sfx.click(); onExit(); };
        wrap.querySelector('#arc-china').onclick = function () { G.sfx.click(); mode = 'china'; play(); };
        wrap.querySelector('#arc-world').onclick = function () { G.sfx.click(); mode = 'world'; play(); };
      }

      function play() {
        score = 0; round = 0; streak = 0;
        var pool = mode === 'china'
          ? U.shuffle(G.mapData.china.filter(function (p) { return ['香港', '澳门'].indexOf(p.id) < 0; }))
          : U.shuffle(G.mapData.world.filter(function (w) { return WORLD_PICKS.indexOf(w.id) >= 0; }));
        var picks = pool.slice(0, totalRounds);

        function nextRound() {
          if (round >= picks.length) {
            var coins = score * 6;
            G.store.recordMapBest(score);
            G.store.addReward(score * 10, coins);
            G.sfx.win();
            wrap.innerHTML =
              '<div class="summary-box">' +
                '<div class="sum-emoji">🗺️</div>' +
                '<h2>挑战结束！命中 ' + score + ' / ' + picks.length + '</h2>' +
                '<div class="sum-stats"><div><span>获得金币</span><strong>💰 +' + coins + '</strong></div><div><span>历史最高</span><strong>🏆 ' + G.store.get().mapBest + '</strong></div></div>' +
                '<div class="sum-actions"><button class="btn btn-secondary" id="a-again">🔄 再来一局</button><button class="btn btn-primary" id="a-home">返回菜单</button></div>' +
              '</div>';
            confettiBurst(wrap);
            wrap.querySelector('#a-again').onclick = function () { G.sfx.click(); play(); };
            wrap.querySelector('#a-home').onclick = function () { G.sfx.click(); startMenu(); };
            return;
          }
          var target = picks[round];
          var label = mode === 'china' ? (target.full + '（简称：' + target.abbr + '）') : target.cn;
          wrap.innerHTML = '';
          var hud = U.el('div', 'quiz-hud');
          var bk = U.el('button', 'btn btn-ghost btn-sm', '← 退出'); bk.onclick = startMenu;
          hud.appendChild(bk);
          hud.appendChild(U.el('div', 'quiz-prog-txt', '第 ' + (round + 1) + '/' + picks.length + ' 题 · 命中 ' + score));
          hud.appendChild(U.el('div', 'quiz-stat-pill', '🔥 连击 ' + streak));
          wrap.appendChild(hud);

          var card = U.el('div', 'quiz-card');
          var qTop2 = U.el('div', 'q-top-row');
          qTop2.appendChild(U.el('div', 'q-stem', '请找出：' + label));
          if (G.tts && G.tts.supported()) {
            qTop2.appendChild(G.tts.makeBtn('请在地图上找出，' + label, '🔊 朗读'));
          }
          card.appendChild(qTop2);
          var mbox = U.el('div', 'q-map-box');
          card.appendChild(mbox);
          wrap.appendChild(card);

          G.widgets.renderInteractiveMap(mbox, { map: mode, target: { codes: [target.id] } }, function (ok) {
            if (ok) { score++; streak++; G.sfx.correct(streak); }
            else { streak = 0; G.sfx.wrong(); }
            setTimeout(function () { round++; nextRound(); }, ok ? 850 : 1400);
          });
        }
        nextRound();
      }
      startMenu();
    }
  };
})();
