(function () {
  var G = window.GEO = window.GEO || {};
  var U = G.util;

  var BOOKS = ['小学入门', '七年级上册', '七年级下册', '八年级上册', '八年级下册'];
  var BOOK_ICONS = { '小学入门': '🌱', '七年级上册': '🌍', '七年级下册': '🧭', '八年级上册': '🇨🇳', '八年级下册': '🏔️' };
  var currentBook = '小学入门';
  var activeAnims = []; // { destroy }
  var root = null;

  function cleanupAnims() {
    while (activeAnims.length) {
      var a = activeAnims.pop();
      try { if (a && typeof a.destroy === 'function') a.destroy(); } catch (e) {}
    }
  }

  function mountAnim(container, animId, step) {
    container.innerHTML = '';
    var def = G.anims.get(animId);
    if (!def) {
      container.appendChild(U.el('div', 'anim-missing', '🎬 动画模块（' + U.esc(animId) + '）准备中'));
      return;
    }
    var box = U.el('div', 'anim-stage-box');
    container.appendChild(box);
    try {
      var inst = def.create(box, { step: step || undefined });
      if (inst) activeAnims.push(inst);
    } catch (e) {
      box.innerHTML = '<div class="anim-missing">动画加载出错：' + U.esc(e.message) + '</div>';
    }
  }

  function sortedUnits() {
    return G.units.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
  }

  function allCardsIndex() {
    var map = {}, list = [];
    sortedUnits().forEach(function (u) {
      (u.lessons || []).forEach(function (L) {
        (L.cards || []).forEach(function (c) {
          var rec = { card: c, lesson: L, unit: u };
          map[c.id] = rec;
          list.push(rec);
        });
      });
    });
    return { map: map, list: list };
  }

  function unitStats(u) {
    var total = 0, seen = 0, master = 0, stars = 0, maxStars = (u.lessons || []).length * 3;
    var st = G.store.get();
    (u.lessons || []).forEach(function (L) {
      var ls = st.lessons[L.id];
      if (ls) stars += (ls.stars || 0);
      (L.cards || []).forEach(function (c) {
        total++;
        var lv = G.store.cardLevel(c.id);
        if (lv >= 1) seen++;
        if (lv >= 3) master++;
      });
    });
    return { total: total, seen: seen, master: master, stars: stars, maxStars: maxStars };
  }

  function bookStats(bookName) {
    var total = 0, seen = 0, master = 0;
    sortedUnits().filter(function (u) { return u.book === bookName; }).forEach(function (u) {
      var s = unitStats(u); total += s.total; seen += s.seen; master += s.master;
    });
    return { total: total, seen: seen, master: master };
  }

  function showToast(msg) {
    var t = U.el('div', 'geo-toast', msg);
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 20);
    setTimeout(function () { t.classList.remove('show'); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 350); }, 2600);
  }

  function flushBadges() {
    var bs = G.store.popBadges();
    bs.forEach(function (b, i) {
      setTimeout(function () { showToast('🏅 解锁新徽章：' + b.emoji + ' ' + b.name + '！'); }, i * 1200);
    });
  }

  // ---- Top Navigation Bar ----
  function renderTopbar(activeTab) {
    var st = G.store.get();
    var lv = G.store.levelInfo();
    var pet = G.store.PETS.filter(function (p) { return p.id === st.pet; })[0] || G.store.PETS[0];
    var dueN = G.store.dueCardIds().length + st.mistakes.length;

    var bar = U.el('header', 'topbar');
    var left = U.el('div', 'tb-brand');
    left.innerHTML = '<span class="tb-logo">🌍</span><div><div class="tb-title">地理大冒险</div><div class="tb-sub">人教版初中地理全覆盖</div></div>';
    left.onclick = function () { G.sfx.click(); showHome(); };

    var nav = U.el('nav', 'tb-nav');
    var tabs = [
      { id: 'home', label: '🗺️ 冒险地图', fn: showHome },
      { id: 'anims', label: '🎬 动画实验室', fn: showAnimLab },
      { id: 'review', label: '⚡ 复习错题' + (dueN ? ' <span class="badge-dot">' + Math.min(dueN, 99) + '</span>' : ''), fn: showReview },
      { id: 'arcade', label: '🎯 找地图', fn: showArcade },
      { id: 'dex', label: '📖 知识图鉴', fn: showDex },
      { id: 'pet', label: pet.emoji + ' 探险屋', fn: showPetHouse },
      { id: 'parent', label: '📊 家长报告', fn: showParentReport }
    ];
    tabs.forEach(function (t) {
      var b = U.el('button', 'tb-tab' + (activeTab === t.id ? ' active' : ''), t.label);
      b.onclick = function () { G.sfx.click(); t.fn(); };
      nav.appendChild(b);
    });

    var right = U.el('div', 'tb-status');
    right.innerHTML =
      '<div class="tb-pill tb-lv" title="' + lv.title + '">Lv.' + lv.level + '</div>' +
      '<div class="tb-pill tb-coin">💰 ' + st.coins + '</div>';
    var muteBtn = U.el('button', 'tb-icon-btn', st.muted ? '🔇' : '🔊');
    muteBtn.title = st.muted ? '开启音效' : '静音';
    muteBtn.onclick = function () { G.store.setMuted(!st.muted); muteBtn.textContent = G.store.get().muted ? '🔇' : '🔊'; if (!G.store.get().muted) G.sfx.click(); };
    right.appendChild(muteBtn);

    bar.appendChild(left); bar.appendChild(nav); bar.appendChild(right);
    return bar;
  }

  function setScreen(activeTab, renderFn) {
    cleanupAnims();
    flushBadges();
    root.innerHTML = '';
    root.appendChild(renderTopbar(activeTab));
    var main = U.el('main', 'main-wrap');
    root.appendChild(main);
    renderFn(main);
    window.scrollTo(0, 0);
  }

  // ---- 1. HOME SCREEN (Adventure Map) ----
  function showHome() {
    setScreen('home', function (main) {
      var st = G.store.get();
      var lv = G.store.levelInfo();
      var pet = G.store.PETS.filter(function (p) { return p.id === st.pet; })[0] || G.store.PETS[0];
      var eqIcons = (st.equipped || []).map(function (id) {
        var it = G.store.ITEMS.filter(function (x) { return x.id === id; })[0];
        return it ? it.emoji : '';
      }).join('');

      // Hero banner
      var idx = allCardsIndex();
      var totalCards = idx.list.length, mastered = 0, seen = 0;
      idx.list.forEach(function (r) {
        var l = G.store.cardLevel(r.card.id);
        if (l >= 1) seen++;
        if (l >= 3) mastered++;
      });
      var pctXp = Math.round((lv.cur / lv.need) * 100);
      var hero = U.el('section', 'hero-card');
      hero.innerHTML =
        '<div class="hero-pet" title="点击去探险屋装扮">' +
          '<div class="pet-bubble">' + pet.emoji + (eqIcons ? '<span class="pet-eq">' + eqIcons + '</span>' : '') + '</div>' +
        '</div>' +
        '<div class="hero-info">' +
          '<div class="hero-hi">你好，<strong>' + U.esc(st.name) + '</strong>！<span class="hero-rank">' + lv.title + ' · Lv.' + lv.level + '</span></div>' +
          '<div class="hero-xp-bar"><div class="hero-xp-fill" style="width:' + pctXp + '%"></div><span>经验 ' + lv.cur + '/' + lv.need + '</span></div>' +
          '<div class="hero-meta">' +
            '<span>🃏 已探索 <b>' + seen + '</b>/' + totalCards + ' 知识点</span>' +
            '<span>⭐ 已精通 <b>' + mastered + '</b> 个</span>' +
            '<span>🔥 最高连击 <b>' + st.bestCombo + '</b></span>' +
            '<span>📅 坚持 <b>' + st.days.length + '</b> 天</span>' +
          '</div>' +
        '</div>';
      hero.querySelector('.hero-pet').onclick = function () { G.sfx.click(); showPetHouse(); };
      main.appendChild(hero);

      // Book Tabs
      var tabs = U.el('div', 'book-tabs');
      BOOKS.forEach(function (bk) {
        var bs = bookStats(bk);
        var pct = bs.total ? Math.round((bs.master / bs.total) * 100) : 0;
        var b = U.el('button', 'book-tab' + (bk === currentBook ? ' active' : ''),
          '<div class="bt-top">' + (BOOK_ICONS[bk] || '📘') + ' ' + bk + '</div>' +
          '<div class="bt-sub">精通 ' + bs.master + '/' + bs.total + ' (' + pct + '%)</div>');
        b.onclick = function () { G.sfx.click(); currentBook = bk; showHome(); };
        tabs.appendChild(b);
      });
      main.appendChild(tabs);

      // Units in current book
      var units = sortedUnits().filter(function (u) { return u.book === currentBook; });
      if (!units.length) {
        main.appendChild(U.el('div', 'empty-box', '该分册课程正在准备中...'));
        return;
      }

      units.forEach(function (u) {
        var us = unitStats(u);
        var uCard = U.el('section', 'unit-card');
        uCard.style.setProperty('--ucolor', u.color || '#3b82f6');
        var uHead = U.el('div', 'unit-head');
        uHead.innerHTML =
          '<div class="unit-icon">' + (u.icon || '🌍') + '</div>' +
          '<div class="unit-meta">' +
            '<h3 class="unit-title">' + U.esc(u.title) + '</h3>' +
            '<div class="unit-sub">知识卡：已探索 ' + us.seen + '/' + us.total + ' · 已精通 ' + us.master + '/' + us.total + ' · ⭐ ' + us.stars + '/' + us.maxStars + '</div>' +
          '</div>';
        uCard.appendChild(uHead);

        var path = U.el('div', 'lesson-grid');
        (u.lessons || []).forEach(function (L, idxL) {
          var ls = st.lessons[L.id] || { explore: false, stars: 0, explain: false };
          var cMaster = 0;
          (L.cards || []).forEach(function (c) { if (G.store.cardLevel(c.id) >= 3) cMaster++; });
          var starTxt = '';
          for (var s = 0; s < 3; s++) starTxt += s < (ls.stars || 0) ? '⭐' : '☆';
          var node = U.el('button', 'lesson-node' + (ls.stars >= 3 ? ' is-done' : ls.explore ? ' is-started' : ''),
            '<div class="ln-num">第' + (idxL + 1) + '关</div>' +
            '<div class="ln-icon">' + (L.icon || '📍') + '</div>' +
            '<div class="ln-title">' + U.esc(L.title) + '</div>' +
            '<div class="ln-stars">' + starTxt + (ls.explain ? ' 🎤' : '') + '</div>' +
            '<div class="ln-prog">精通 ' + cMaster + '/' + (L.cards || []).length + '</div>');
          node.onclick = function () { G.sfx.click(); showLesson(u, L, 'explore'); };
          path.appendChild(node);
        });

        // Boss Gate node at end of unit
        var bossRec = st.bosses[u.id];
        var bossNode = U.el('button', 'lesson-node boss-node' + (bossRec ? ' is-done' : ''),
          '<div class="ln-num">章节 BOSS</div>' +
          '<div class="ln-icon">' + (bossRec ? '🏆' : '🐉') + '</div>' +
          '<div class="ln-title">守关大挑战</div>' +
          '<div class="ln-stars">' + (bossRec ? '已击败 ' + bossRec.wins + ' 次' : '赢取章节徽章') + '</div>' +
          '<div class="ln-prog">综合测验</div>');
        bossNode.onclick = function () { G.sfx.click(); startUnitBoss(u); };
        path.appendChild(bossNode);

        uCard.appendChild(path);
        main.appendChild(uCard);
      });
    });
  }

  // ---- 2. LESSON SCREEN (Explore -> Play -> Explain) ----
  function showLesson(unit, lesson, stage) {
    setScreen('home', function (main) {
      var st = G.store.get();
      var ls = st.lessons[lesson.id] || { explore: false, stars: 0, explain: false };

      // Header + Stage stepper
      var head = U.el('div', 'lesson-head');
      head.style.borderLeftColor = unit.color || '#3b82f6';
      var bk = U.el('button', 'btn btn-ghost btn-sm', '← 返回地图');
      bk.onclick = function () { G.sfx.click(); showHome(); };
      head.appendChild(bk);
      head.appendChild(U.el('div', 'lh-info',
        '<div class="lh-crumb">' + U.esc(unit.book + ' · ' + unit.title) + '</div>' +
        '<h2 class="lh-title">' + (lesson.icon || '📍') + ' ' + U.esc(lesson.title) + '</h2>'));
      main.appendChild(head);

      var stepper = U.el('div', 'stage-tabs');
      var stages = [
        { id: 'explore', label: '1️⃣ 奇幻探索' + (ls.explore ? ' ✓' : '') },
        { id: 'play', label: '2️⃣ 趣味闯关' + (ls.stars ? ' ⭐×' + ls.stars : '') },
        { id: 'explain', label: '3️⃣ 小小讲师' + (ls.explain ? ' 🎤' : '') }
      ];
      stages.forEach(function (sg) {
        var b = U.el('button', 'stage-tab' + (stage === sg.id ? ' active' : ''), sg.label);
        b.onclick = function () { G.sfx.click(); showLesson(unit, lesson, sg.id); };
        stepper.appendChild(b);
      });
      main.appendChild(stepper);

      var body = U.el('div', 'lesson-body');
      main.appendChild(body);

      if (stage === 'explore') renderExplore(body, unit, lesson);
      else if (stage === 'play') renderPlay(body, unit, lesson);
      else renderExplain(body, unit, lesson);
    });
  }

  function renderExplore(body, unit, lesson) {
    // Story hook
    if (lesson.intro) {
      body.appendChild(U.el('div', 'intro-banner', '<span class="ib-ico">🧭</span><p>' + U.esc(lesson.intro) + '</p>'));
    }

    // Lesson Animations
    var animList = lesson.anims || [];
    if (animList.length) {
      var aSec = U.el('section', 'explore-sec');
      aSec.appendChild(U.el('h3', 'sec-title', '🎬 互动地理实验室（动手拖一拖、点一点！）'));
      if (animList.length > 1) {
        var aTabs = U.el('div', 'anim-switcher');
        aSec.appendChild(aTabs);
        var stageEl = U.el('div', 'anim-host');
        var capEl = U.el('div', 'anim-caption');
        aSec.appendChild(stageEl);
        aSec.appendChild(capEl);
        function openIdx(i) {
          cleanupAnims();
          for (var j = 0; j < aTabs.children.length; j++) aTabs.children[j].classList.toggle('active', j === i);
          var item = animList[i];
          var def = G.anims.get(item.id);
          capEl.textContent = item.caption || (def ? def.title : '');
          mountAnim(stageEl, item.id, item.step);
        }
        animList.forEach(function (item, i) {
          var def = G.anims.get(item.id);
          var b = U.el('button', 'btn btn-sm btn-chip', '🎬 ' + (item.caption || (def ? def.title : item.id)));
          b.onclick = function () { G.sfx.click(); openIdx(i); };
          aTabs.appendChild(b);
        });
        openIdx(0);
      } else {
        var one = animList[0];
        var stageOne = U.el('div', 'anim-host');
        aSec.appendChild(stageOne);
        if (one.caption) aSec.appendChild(U.el('div', 'anim-caption', U.esc(one.caption)));
        mountAnim(stageOne, one.id, one.step);
      }
      body.appendChild(aSec);
    }

    // Knowledge Cards Collection
    var cSec = U.el('section', 'explore-sec');
    var cards = lesson.cards || [];
    cSec.appendChild(U.el('h3', 'sec-title', '🃏 收集本课知识卡（点击卡片翻开并收集，共 ' + cards.length + ' 张）'));
    var cGrid = U.el('div', 'kcard-grid');
    cSec.appendChild(cGrid);

    var modalHost = U.el('div');
    cSec.appendChild(modalHost);

    cards.forEach(function (c, i) {
      var lv = G.store.cardLevel(c.id);
      var lvTxt = ['未收集', '已收集', '熟悉中', '已精通 ⭐'][lv] || '未收集';
      var cardEl = U.el('div', 'kcard' + (lv >= 1 ? ' is-seen' : '') + (lv >= 3 ? ' is-master' : ''));
      cardEl.innerHTML =
        '<div class="kc-head"><span class="kc-idx">#' + (i + 1) + '</span><span class="kc-badge lv-' + lv + '">' + lvTxt + '</span></div>' +
        '<h4 class="kc-title">' + U.esc(c.title) + '</h4>' +
        '<p class="kc-text">' + U.esc(c.text) + '</p>' +
        (c.tip ? '<div class="kc-tip">💡 ' + U.esc(c.tip) + '</div>' : '') +
        '<div class="kc-foot"></div>';

      var foot = cardEl.querySelector('.kc-foot');
      var colBtn = U.el('button', 'btn btn-sm ' + (lv >= 1 ? 'btn-ghost' : 'btn-primary'), lv >= 1 ? '✅ 已收入图鉴' : '✨ 点击收集 (+3💰)');
      colBtn.onclick = function () {
        var isNew = G.store.seeCard(c.id);
        G.sfx.flip();
        if (isNew) {
          colBtn.textContent = '✅ 已收入图鉴';
          colBtn.className = 'btn btn-sm btn-ghost';
          cardEl.classList.add('is-seen');
          cardEl.querySelector('.kc-badge').textContent = '已收集';
          cardEl.querySelector('.kc-badge').className = 'kc-badge lv-1';
          showToast('🃏 收集知识卡「' + c.title + '」+3💰');
          flushBadges();
        }
      };
      foot.appendChild(colBtn);

      if (c.anim && G.anims.get(c.anim.id)) {
        var anBtn = U.el('button', 'btn btn-sm btn-secondary', '🎬 看演示');
        anBtn.onclick = function () {
          G.sfx.click();
          openAnimModal(c.title, c.anim.id, c.anim.step);
        };
        foot.appendChild(anBtn);
      }
      cGrid.appendChild(cardEl);
    });

    // Bottom CTA to Play
    var cta = U.el('div', 'explore-cta');
    var allBtn = U.el('button', 'btn btn-primary btn-lg', '🚀 知识卡都看懂了！去趣味闯关 →');
    allBtn.onclick = function () {
      G.sfx.click();
      cards.forEach(function (c) { G.store.seeCard(c.id); });
      G.store.setLessonExplore(lesson.id);
      showLesson(unit, lesson, 'play');
    };
    cta.appendChild(allBtn);
    cSec.appendChild(cta);
    body.appendChild(cSec);
  }

  function openAnimModal(title, animId, step) {
    var overlay = U.el('div', 'modal-overlay');
    var box = U.el('div', 'modal-box');
    var head = U.el('div', 'modal-head');
    head.appendChild(U.el('h3', '', '🎬 ' + U.esc(title)));
    var close = U.el('button', 'btn btn-ghost btn-sm', '✕ 关闭');
    var animInst = null;
    function doClose() {
      if (animInst && animInst.destroy) try { animInst.destroy(); } catch (e) {}
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }
    close.onclick = doClose;
    overlay.onclick = function (e) { if (e.target === overlay) doClose(); };
    head.appendChild(close);
    box.appendChild(head);
    var stage = U.el('div', 'modal-anim-stage');
    box.appendChild(stage);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    var def = G.anims.get(animId);
    if (def) { try { animInst = def.create(stage, { step: step || undefined }); } catch (e) {} }
  }

  // Pick a balanced set of questions for a lesson run (covers every card, prioritizes unmastered!)
  function pickLessonQuestions(lesson, maxN) {
    var qs = (lesson.questions || []).map(function (q, i) { return { q: q, lessonId: lesson.id, qIndex: i }; });
    if (qs.length <= maxN) return U.shuffle(qs);
    // Group by cardId, prioritize cards with lower mastery
    var byCard = {};
    qs.forEach(function (item) {
      (byCard[item.q.k] = byCard[item.q.k] || []).push(item);
    });
    var chosen = [], used = {};
    var cardIds = Object.keys(byCard).sort(function (a, b) { return G.store.cardLevel(a) - G.store.cardLevel(b); });
    // First pass: at least 1 question per card
    cardIds.forEach(function (cid) {
      var list = U.shuffle(byCard[cid]);
      chosen.push(list[0]); used[list[0].qIndex] = true;
    });
    // Second pass: fill up to maxN with remaining questions
    var rest = U.shuffle(qs.filter(function (x) { return !used[x.qIndex]; }));
    while (chosen.length < maxN && rest.length) chosen.push(rest.shift());
    return U.shuffle(chosen);
  }

  function renderPlay(body, unit, lesson) {
    var items = pickLessonQuestions(lesson, 10);
    G.quiz.run(body, {
      mode: 'lesson',
      title: lesson.title,
      lessonId: lesson.id,
      unitId: unit.id,
      items: items,
      onExit: function () { showLesson(unit, lesson, 'explore'); },
      onRetry: function () { showLesson(unit, lesson, 'play'); },
      onComplete: function () { showLesson(unit, lesson, 'explain'); }
    });
  }

  function renderExplain(body, unit, lesson) {
    var list = lesson.explain || [];
    body.appendChild(U.el('div', 'intro-banner',
      '<span class="ib-ico">🎤</span><p><strong>“小小讲师”挑战：</strong>能讲清楚才算真学会！大声用自己的话回答下面的问题（可以讲给爸爸妈妈听），然后点开参考要点核对打勾！</p>'));

    if (!list.length) {
      body.appendChild(U.el('div', 'empty-box', '本课没有口述题，可以直接返回地图去下一关！'));
      return;
    }

    var checkedTotal = 0, totalPoints = 0;
    list.forEach(function (ex) { totalPoints += (ex.points || []).length; });

    list.forEach(function (ex, idx) {
      var card = U.el('div', 'explain-card');
      card.appendChild(U.el('div', 'ex-q', '<span class="ex-num">Q' + (idx + 1) + '</span> ' + U.esc(ex.q)));
      var revealBtn = U.el('button', 'btn btn-secondary btn-sm', '👀 我讲完了，核对得分要点');
      var ptsBox = U.el('div', 'ex-points hidden');
      (ex.points || []).forEach(function (pt) {
        var lbl = U.el('label', 'ex-pt');
        var cb = document.createElement('input'); cb.type = 'checkbox';
        cb.onchange = function () {
          G.sfx.click();
          checkedTotal += cb.checked ? 1 : -1;
          updateDoneBtn();
        };
        lbl.appendChild(cb);
        lbl.appendChild(U.el('span', '', U.esc(pt)));
        ptsBox.appendChild(lbl);
      });
      revealBtn.onclick = function () {
        G.sfx.flip();
        ptsBox.classList.remove('hidden');
        revealBtn.classList.add('hidden');
      };
      card.appendChild(revealBtn);
      card.appendChild(ptsBox);
      body.appendChild(card);
    });

    var foot = U.el('div', 'explore-cta');
    var doneBtn = U.el('button', 'btn btn-primary btn-lg', '🎤 勾选我讲对的要点后领取勋章');
    doneBtn.disabled = true;
    function updateDoneBtn() {
      var ok = checkedTotal >= Math.ceil(totalPoints * 0.6);
      doneBtn.disabled = !ok;
      doneBtn.textContent = ok ? '🏆 我都讲清楚啦！领取小老师勋章 (+20💰)' : '已勾选 ' + checkedTotal + '/' + totalPoints + ' 个要点（勾选 60% 以上可领奖）';
    }
    doneBtn.onclick = function () {
      var first = G.store.setLessonExplain(lesson.id);
      G.sfx.win();
      showToast(first ? '🎤 恭喜获得「小小讲师」勋章！+20💰 +35XP' : '👏 讲解非常清晰！继续保持！');
      flushBadges();
      showHome();
    };
    foot.appendChild(doneBtn);
    body.appendChild(foot);
  }

  // ---- 3. UNIT BOSS BATTLE ----
  function startUnitBoss(unit) {
    setScreen('home', function (main) {
      var all = [];
      (unit.lessons || []).forEach(function (L) {
        (L.questions || []).forEach(function (q, i) {
          all.push({ q: q, lessonId: L.id, qIndex: i });
        });
      });
      // Prioritize hard questions + mix across lessons
      var hard = U.shuffle(all.filter(function (x) { return x.q.hard; }));
      var norm = U.shuffle(all.filter(function (x) { return !x.q.hard; }));
      var picks = U.shuffle(hard.slice(0, 6).concat(norm.slice(0, Math.max(0, 12 - Math.min(6, hard.length)))));
      G.quiz.run(main, {
        mode: 'boss',
        title: unit.title + ' · BOSS 战',
        unitId: unit.id,
        items: picks,
        onExit: showHome,
        onRetry: function () { startUnitBoss(unit); },
        onComplete: showHome
      });
    });
  }

  // ---- 4. ANIMATION LAB (Browse all 29 animations) ----
  function showAnimLab() {
    setScreen('anims', function (main) {
      main.appendChild(U.el('h2', 'page-title', '🎬 地理现象互动实验室'));
      main.appendChild(U.el('p', 'page-sub', '看不见摸不着的地球自转、公转、等高线、板块漂移、季风、地上河……点开就能亲手操作！'));

      var keys = Object.keys(G.anims.list);
      var stageWrap = U.el('div', 'lab-stage hidden');
      main.appendChild(stageWrap);

      var grid = U.el('div', 'lab-grid');
      keys.forEach(function (id) {
        var def = G.anims.list[id];
        var btn = U.el('button', 'lab-card', '<div class="lab-ico">🎬</div><div class="lab-name">' + U.esc(def.title || id) + '</div>');
        btn.onclick = function () {
          G.sfx.click();
          cleanupAnims();
          stageWrap.classList.remove('hidden');
          stageWrap.innerHTML = '<div class="lab-stage-head"><h3>🎬 ' + U.esc(def.title || id) + '</h3><button class="btn btn-ghost btn-sm" id="lab-close">收起</button></div><div class="lab-stage-body"></div>';
          stageWrap.querySelector('#lab-close').onclick = function () { cleanupAnims(); stageWrap.classList.add('hidden'); };
          mountAnim(stageWrap.querySelector('.lab-stage-body'), id);
          stageWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
        grid.appendChild(btn);
      });
      main.appendChild(grid);
    });
  }

  // ---- 5. REVIEW & MISTAKE BUSTER ----
  function showReview() {
    setScreen('review', function (main) {
      var st = G.store.get();
      var dueIds = G.store.dueCardIds();
      var mistakes = st.mistakes || [];

      main.appendChild(U.el('h2', 'page-title', '⚡ 智能复习 & 错题消灭营'));
      var box = U.el('div', 'review-grid');

      // Card 1: Mistake Buster
      var c1 = U.el('div', 'review-card');
      c1.innerHTML = '<div class="rc-ico">🎯</div><h3>错题消灭战</h3><p>当前错题本中有 <strong>' + mistakes.length + '</strong> 道题，答对后自动移出错题本！</p>';
      var b1 = U.el('button', 'btn btn-primary', mistakes.length ? '开始消灭错题 (' + mistakes.length + ')' : '错题本空空如也 ✨');
      b1.disabled = !mistakes.length;
      b1.onclick = function () {
        G.sfx.click();
        var items = [];
        mistakes.slice(0, 12).forEach(function (m) {
          var found = findQuestion(m.lessonId, m.qIndex);
          if (found) items.push(found);
        });
        G.quiz.run(main, { mode: 'review', title: '错题消灭战', items: items, onExit: showReview, onComplete: showReview });
      };
      c1.appendChild(b1);
      box.appendChild(c1);

      // Card 2: SRS Due Review
      var c2 = U.el('div', 'review-card');
      c2.innerHTML = '<div class="rc-ico">🧠</div><h3>遗忘曲线复习</h3><p>系统为你挑出 <strong>' + dueIds.length + '</strong> 个待巩固知识点，趁热打铁冲向精通！</p>';
      var b2 = U.el('button', 'btn btn-secondary', dueIds.length ? '开始智能复习' : '暂无到期知识点 👍');
      b2.disabled = !dueIds.length;
      b2.onclick = function () {
        G.sfx.click();
        var items = [];
        U.shuffle(dueIds).slice(0, 10).forEach(function (cid) {
          var qs = findQuestionsByCard(cid);
          if (qs.length) items.push(U.shuffle(qs)[0]);
        });
        G.quiz.run(main, { mode: 'review', title: '智能巩固复习', items: items, onExit: showReview, onComplete: showReview });
      };
      c2.appendChild(b2);
      box.appendChild(c2);

      // Card 3: Random Mixed Challenge
      var c3 = U.el('div', 'review-card');
      c3.innerHTML = '<div class="rc-ico">🎲</div><h3>全书随机大乱斗</h3><p>从已探索的知识点中随机抽 10 题，检验综合实力！</p>';
      var b3 = U.el('button', 'btn btn-secondary', '来一局 10 题挑战');
      b3.onclick = function () {
        G.sfx.click();
        var pool = [];
        sortedUnits().forEach(function (u) {
          (u.lessons || []).forEach(function (L) {
            (L.questions || []).forEach(function (q, i) {
              if (G.store.cardLevel(q.k) >= 1) pool.push({ q: q, lessonId: L.id, qIndex: i });
            });
          });
        });
        if (pool.length < 5) {
          // fallback: pick from all questions
          sortedUnits().forEach(function (u) {
            (u.lessons || []).forEach(function (L) {
              (L.questions || []).forEach(function (q, i) { pool.push({ q: q, lessonId: L.id, qIndex: i }); });
            });
          });
        }
        G.quiz.run(main, { mode: 'review', title: '随机大乱斗', items: U.shuffle(pool).slice(0, 10), onExit: showReview, onComplete: showReview });
      };
      c3.appendChild(b3);
      box.appendChild(c3);

      main.appendChild(box);
    });
  }

  function findQuestion(lessonId, qIndex) {
    for (var i = 0; i < G.units.length; i++) {
      var ls = G.units[i].lessons || [];
      for (var j = 0; j < ls.length; j++) {
        if (ls[j].id === lessonId && ls[j].questions[qIndex]) {
          return { q: ls[j].questions[qIndex], lessonId: lessonId, qIndex: qIndex };
        }
      }
    }
    return null;
  }

  function findQuestionsByCard(cardId) {
    var out = [];
    G.units.forEach(function (u) {
      (u.lessons || []).forEach(function (L) {
        (L.questions || []).forEach(function (q, i) {
          if (q.k === cardId) out.push({ q: q, lessonId: L.id, qIndex: i });
        });
      });
    });
    return out;
  }

  // ---- 6. MAP ARCADE ----
  function showArcade() {
    setScreen('arcade', function (main) {
      G.quiz.runMapArcade(main, showHome);
    });
  }

  // ---- 7. KNOWLEDGE ENCYCLOPEDIA (图鉴) ----
  function showDex() {
    setScreen('dex', function (main) {
      var idx = allCardsIndex();
      main.appendChild(U.el('h2', 'page-title', '📖 地理知识全图鉴（共 ' + idx.list.length + ' 个知识点）'));

      var filterBar = U.el('div', 'dex-filter');
      var search = document.createElement('input');
      search.className = 'dex-search';
      search.placeholder = '🔍 搜索知识点（如：季风、等高线、长江、秦岭、日本...）';
      var selBook = document.createElement('select');
      selBook.className = 'dex-select';
      selBook.innerHTML = '<option value="">全部分册</option>' + BOOKS.map(function (b) { return '<option value="' + b + '">' + b + '</option>'; }).join('');
      var selLv = document.createElement('select');
      selLv.className = 'dex-select';
      selLv.innerHTML = '<option value="all">全部掌握度</option><option value="0">未探索</option><option value="1">已收集</option><option value="2">熟悉中</option><option value="3">已精通 ⭐</option>';
      filterBar.appendChild(search); filterBar.appendChild(selBook); filterBar.appendChild(selLv);
      main.appendChild(filterBar);

      var listEl = U.el('div', 'dex-list');
      main.appendChild(listEl);

      function renderList() {
        var kw = search.value.trim().toLowerCase();
        var bk = selBook.value, lvF = selLv.value;
        var filtered = idx.list.filter(function (r) {
          if (bk && r.unit.book !== bk) return false;
          var lv = G.store.cardLevel(r.card.id);
          if (lvF !== 'all' && String(lv) !== lvF) return false;
          if (kw && (r.card.title + r.card.text + r.unit.title + r.lesson.title).toLowerCase().indexOf(kw) < 0) return false;
          return true;
        });
        listEl.innerHTML = '<div class="dex-count">匹配到 ' + filtered.length + ' 条知识点（展示前 80 条）</div>';
        filtered.slice(0, 80).forEach(function (r) {
          var lv = G.store.cardLevel(r.card.id);
          var lvTxt = ['未探索', '已收集', '熟悉中', '已精通 ⭐'][lv];
          var row = U.el('div', 'dex-item');
          row.innerHTML =
            '<div class="di-top"><span class="di-tag">' + U.esc(r.unit.book + ' · ' + r.lesson.title) + '</span><span class="kc-badge lv-' + lv + '">' + lvTxt + '</span></div>' +
            '<div class="di-title">' + U.esc(r.card.title) + '</div>' +
            '<div class="di-text">' + U.esc(r.card.text) + '</div>' +
            (r.card.tip ? '<div class="kc-tip">💡 ' + U.esc(r.card.tip) + '</div>' : '');
          listEl.appendChild(row);
        });
      }
      search.oninput = renderList; selBook.onchange = renderList; selLv.onchange = renderList;
      renderList();
    });
  }

  // ---- 8. PET HOUSE & BADGES ----
  function showPetHouse() {
    setScreen('pet', function (main) {
      var st = G.store.get();
      main.appendChild(U.el('h2', 'page-title', '🐾 我的探险小屋'));

      // Name & Pet selector
      var sec1 = U.el('section', 'house-sec');
      sec1.innerHTML = '<h3>选择你的地理小搭档</h3>';
      var nameRow = U.el('div', 'name-row');
      nameRow.innerHTML = '<label>探险家昵称：</label>';
      var inp = document.createElement('input'); inp.value = st.name; inp.className = 'dex-search'; inp.style.maxWidth = '200px';
      var saveN = U.el('button', 'btn btn-sm btn-primary', '保存名字');
      saveN.onclick = function () { G.store.setName(inp.value); G.sfx.click(); showToast('✅ 昵称已更新！'); showPetHouse(); };
      nameRow.appendChild(inp); nameRow.appendChild(saveN);
      sec1.appendChild(nameRow);

      var petGrid = U.el('div', 'pet-grid');
      G.store.PETS.forEach(function (p) {
        var card = U.el('button', 'pet-card' + (st.pet === p.id ? ' active' : ''),
          '<div class="pc-emo">' + p.emoji + '</div><div class="pc-name">' + p.name + '</div><div class="pc-desc">' + p.desc + '</div>');
        card.onclick = function () { G.store.setPet(p.id); G.sfx.flip(); showPetHouse(); };
        petGrid.appendChild(card);
      });
      sec1.appendChild(petGrid);
      main.appendChild(sec1);

      // Shop
      var sec2 = U.el('section', 'house-sec');
      sec2.innerHTML = '<h3>🎒 探险装备商店（当前金币：💰 ' + st.coins + '，最多同时佩戴 3 件）</h3>';
      var shopGrid = U.el('div', 'shop-grid');
      G.store.ITEMS.forEach(function (it) {
        var owned = st.owned.indexOf(it.id) >= 0;
        var eq = st.equipped.indexOf(it.id) >= 0;
        var card = U.el('div', 'shop-card' + (eq ? ' is-eq' : ''));
        card.innerHTML = '<div class="sc-emo">' + it.emoji + '</div><div class="sc-name">' + it.name + '</div>';
        var btn = U.el('button', 'btn btn-sm ' + (owned ? (eq ? 'btn-primary' : 'btn-secondary') : 'btn-ghost'),
          owned ? (eq ? '✅ 佩戴中（点卸下）' : '佩戴') : '💰 ' + it.price + ' 购买');
        btn.onclick = function () {
          if (owned) { G.store.toggleEquip(it.id); G.sfx.click(); showPetHouse(); }
          else if (G.store.buyItem(it.id)) { G.sfx.coin(); showToast('🎉 购得「' + it.name + '」！'); showPetHouse(); }
          else { G.sfx.wrong(); showToast('💰 金币还不够，多闯几关赚金币吧！'); }
        };
        card.appendChild(btn);
        shopGrid.appendChild(card);
      });
      sec2.appendChild(shopGrid);
      main.appendChild(sec2);

      // Badges
      var sec3 = U.el('section', 'house-sec');
      sec3.innerHTML = '<h3>🏅 荣誉徽章墙</h3>';
      var bGrid = U.el('div', 'badge-grid');
      G.store.BADGES.forEach(function (b) {
        var has = !!st.badges[b.id];
        bGrid.appendChild(U.el('div', 'badge-card' + (has ? ' unlocked' : ''),
          '<div class="bc-emo">' + (has ? b.emoji : '🔒') + '</div><div class="bc-name">' + b.name + '</div><div class="bc-desc">' + b.desc + '</div>'));
      });
      sec3.appendChild(bGrid);
      main.appendChild(sec3);
    });
  }

  // ---- 9. PARENT PROGRESS REPORT & SAVE BACKUP ----
  function showParentReport() {
    setScreen('parent', function (main) {
      var st = G.store.get();
      var idx = allCardsIndex();
      var total = idx.list.length, seen = 0, master = 0;
      idx.list.forEach(function (r) { var l = G.store.cardLevel(r.card.id); if (l >= 1) seen++; if (l >= 3) master++; });

      main.appendChild(U.el('h2', 'page-title', '📊 家长学习报告 & 存档管理'));
      var kpi = U.el('div', 'kpi-row');
      kpi.innerHTML =
        '<div class="kpi-box"><span>总知识点覆盖</span><strong>' + total + ' 个</strong></div>' +
        '<div class="kpi-box"><span>已探索</span><strong>' + seen + ' (' + Math.round(seen / Math.max(1, total) * 100) + '%)</strong></div>' +
        '<div class="kpi-box"><span>已精通 ⭐</span><strong>' + master + ' (' + Math.round(master / Math.max(1, total) * 100) + '%)</strong></div>' +
        '<div class="kpi-box"><span>累计学习天数</span><strong>' + st.days.length + ' 天</strong></div>';
      main.appendChild(kpi);

      // Per-book table
      var tbl = U.el('div', 'report-list');
      BOOKS.forEach(function (bk) {
        var bs = bookStats(bk);
        var pctM = bs.total ? Math.round(bs.master / bs.total * 100) : 0;
        var pctS = bs.total ? Math.round(bs.seen / bs.total * 100) : 0;
        tbl.appendChild(U.el('div', 'rep-row',
          '<div class="rep-head"><strong>' + (BOOK_ICONS[bk] || '') + ' ' + bk + '</strong><span>已探索 ' + bs.seen + '/' + bs.total + ' · 已精通 ' + bs.master + '/' + bs.total + ' (' + pctM + '%)</span></div>' +
          '<div class="rep-bar"><div class="rep-seen" style="width:' + pctS + '%"></div><div class="rep-master" style="width:' + pctM + '%"></div></div>'));
      });
      main.appendChild(tbl);

      // Backup / Restore (for Windows <-> Mac transfer)
      var bak = U.el('section', 'house-sec');
      bak.innerHTML = '<h3>💾 学习进度备份与迁移（换电脑也能接着学）</h3><p style="color:#64748b;font-size:14px">学习进度默认保存在当前浏览器中。如需更换电脑（如 Windows 换到 Mac），可导出存档文件并在新电脑导入。</p>';
      var btns = U.el('div', 'arcade-btns');
      var expBtn = U.el('button', 'btn btn-secondary', '⬇️ 导出学习存档');
      expBtn.onclick = function () {
        var blob = new Blob([G.store.exportSave()], { type: 'application/json' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = '地理大冒险存档_' + new Date().toISOString().slice(0, 10) + '.json';
        a.click();
      };
      var impBtn = U.el('button', 'btn btn-secondary', '⬆️ 导入学习存档');
      var fileInp = document.createElement('input'); fileInp.type = 'file'; fileInp.accept = '.json'; fileInp.style.display = 'none';
      fileInp.onchange = function () {
        var f = fileInp.files[0]; if (!f) return;
        var r = new FileReader();
        r.onload = function () {
          try { G.store.importSave(r.result); showToast('✅ 存档导入成功！'); showParentReport(); }
          catch (e) { showToast('❌ 存档文件格式不正确'); }
        };
        r.readAsText(f);
      };
      impBtn.onclick = function () { fileInp.click(); };
      var rstBtn = U.el('button', 'btn btn-ghost', '🗑️ 清空进度重新开始');
      rstBtn.onclick = function () {
        if (confirm('确定要清空所有学习记录和金币吗？此操作无法撤销。')) { G.store.reset(); showToast('已重置进度'); showParentReport(); }
      };
      btns.appendChild(expBtn); btns.appendChild(impBtn); btns.appendChild(rstBtn); btns.appendChild(fileInp);
      bak.appendChild(btns);
      main.appendChild(bak);
    });
  }

  // ---- Boot ----
  G.boot = function () {
    G.store.load();
    root = document.getElementById('app');
    if (!root) { root = U.el('div'); root.id = 'app'; document.body.appendChild(root); }
    showHome();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', G.boot);
  else setTimeout(G.boot, 0);
})();
