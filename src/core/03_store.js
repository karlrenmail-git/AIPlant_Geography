(function () {
  var G = window.GEO = window.GEO || {};
  var KEY = 'geo_adventure_save_v1';

  var PETS = [
    { id: 'penguin', name: '探险企鹅·波波', emoji: '🐧', desc: '来自南极的勇敢小向导，最爱看地图！' },
    { id: 'panda', name: '竹林熊猫·团团', emoji: '🐼', desc: '来自四川盆地的美食家，懂遍中国山河！' },
    { id: 'fox', name: '沙漠小狐·星辰', emoji: '🦊', desc: '耳朵灵敏的小天文家，熟悉地球与气候！' }
  ];

  var ITEMS = [
    { id: 'hat', name: '探险家草帽', emoji: '🤠', price: 60 },
    { id: 'scope', name: '黄金望远镜', emoji: '🔭', price: 90 },
    { id: 'compass', name: '神秘指南针', emoji: '🧭', price: 120 },
    { id: 'globe', name: '迷你发光地球仪', emoji: '🌍', price: 150 },
    { id: 'crown', name: '地理王者皇冠', emoji: '👑', price: 240 },
    { id: 'rocket', name: '星空小火箭', emoji: '🚀', price: 300 },
    { id: 'camera', name: '风光拍立得', emoji: '📷', price: 110 },
    { id: 'tent', name: '野营小帐篷', emoji: '⛺', price: 140 }
  ];

  var BADGES = [
    { id: 'first_card', name: '初次启程', emoji: '🎒', desc: '收集第 1 张知识卡' },
    { id: 'cards_20', name: '知识猎手', emoji: '🃏', desc: '收集 20 张知识卡' },
    { id: 'cards_100', name: '百科全书', emoji: '📚', desc: '收集 100 张知识卡' },
    { id: 'master_10', name: '融会贯通', emoji: '⭐', desc: '精通 10 个知识点' },
    { id: 'master_50', name: '地理学霸', emoji: '🌟', desc: '精通 50 个知识点' },
    { id: 'combo_5', name: '势如破竹', emoji: '🔥', desc: '答题达成 5 连击' },
    { id: 'combo_12', name: '无敌连击', emoji: '⚡', desc: '答题达成 12 连击' },
    { id: 'first_boss', name: '屠龙勇士', emoji: '🐉', desc: '击败第 1 个章节守护兽' },
    { id: 'boss_5', name: '大陆征服者', emoji: '🏆', desc: '击败 5 个章节守护兽' },
    { id: 'teacher_3', name: '小小讲师', emoji: '🎤', desc: '完成 3 次“小老师讲解”' },
    { id: 'map_pro', name: '活地图', emoji: '🗺️', desc: '极速找地图单局得分 ≥ 8' },
    { id: 'streak_3', name: '坚持不懈', emoji: '📅', desc: '累计学习 3 天' }
  ];

  function defaultState() {
    return {
      name: '小探险家',
      pet: 'penguin',
      equipped: [],
      owned: [],
      xp: 0,
      coins: 30,
      bestCombo: 0,
      mapBest: 0,
      days: [],
      todayKey: '',
      todayDone: 0,
      cards: {},     // cardId -> { seen:bool, right:0, wrong:0, streak:0, level:0..3, next:ts }
      lessons: {},   // lessonId -> { explore:bool, stars:0..3, explain:bool }
      bosses: {},    // unitId -> { wins:n, bestHp:n }
      mistakes: [],  // [{ lessonId, qIndex, k, ts }]
      badges: {},    // badgeId -> ts
      muted: false
    };
  }

  var state = defaultState();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        var def = defaultState();
        for (var k in def) if (parsed[k] !== undefined) def[k] = parsed[k];
        state = def;
      }
    } catch (e) {}
    if (G.sfx) G.sfx.setMuted(!!state.muted);
    touchDay();
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function touchDay() {
    var t = todayStr();
    if (state.todayKey !== t) {
      state.todayKey = t;
      state.todayDone = 0;
    }
    if (state.days.indexOf(t) < 0) state.days.push(t);
    if (state.days.length >= 3) unlockBadge('streak_3');
    save();
  }

  function levelInfo() {
    var xp = state.xp || 0;
    var lv = 1, need = 100;
    while (xp >= need) { xp -= need; lv++; need = 100 + (lv - 1) * 40; }
    var titles = ['见习小向导', '地图侦察兵', '山川探险家', '海洋领航员', '气候预测师', '环球旅行家', '地球守护者', '地理大宗师'];
    var title = titles[Math.min(titles.length - 1, Math.floor((lv - 1) / 2))];
    return { level: lv, cur: xp, need: need, title: title };
  }

  var badgeQueue = [];
  function unlockBadge(id) {
    if (state.badges[id]) return false;
    state.badges[id] = Date.now();
    var b = BADGES.filter(function (x) { return x.id === id; })[0];
    if (b) badgeQueue.push(b);
    return true;
  }

  function checkBadges() {
    var seenN = 0, masterN = 0;
    for (var id in state.cards) {
      if (state.cards[id].seen) seenN++;
      if ((state.cards[id].level || 0) >= 3) masterN++;
    }
    if (seenN >= 1) unlockBadge('first_card');
    if (seenN >= 20) unlockBadge('cards_20');
    if (seenN >= 100) unlockBadge('cards_100');
    if (masterN >= 10) unlockBadge('master_10');
    if (masterN >= 50) unlockBadge('master_50');
    if (state.bestCombo >= 5) unlockBadge('combo_5');
    if (state.bestCombo >= 12) unlockBadge('combo_12');
    var bossN = Object.keys(state.bosses).length;
    if (bossN >= 1) unlockBadge('first_boss');
    if (bossN >= 5) unlockBadge('boss_5');
    var expN = 0;
    for (var lid in state.lessons) if (state.lessons[lid].explain) expN++;
    if (expN >= 3) unlockBadge('teacher_3');
    if (state.mapBest >= 8) unlockBadge('map_pro');
  }

  // SRS intervals in hours for mastery levels 1, 2, 3
  var SRS_HOURS = [0, 8, 48, 168];

  G.store = {
    PETS: PETS,
    ITEMS: ITEMS,
    BADGES: BADGES,
    load: load,
    save: save,
    get: function () { return state; },
    levelInfo: levelInfo,
    popBadges: function () { var q = badgeQueue.slice(); badgeQueue = []; return q; },

    addReward: function (xp, coins) {
      var prevLv = levelInfo().level;
      state.xp += (xp || 0);
      state.coins += (coins || 0);
      state.todayDone += 1;
      save();
      var newLv = levelInfo().level;
      return { leveledUp: newLv > prevLv, level: newLv };
    },

    seeCard: function (cardId) {
      var c = state.cards[cardId] || { seen: false, right: 0, wrong: 0, streak: 0, level: 0, next: 0 };
      var isNew = !c.seen;
      c.seen = true;
      if (c.level < 1) { c.level = 1; c.next = Date.now() + 2 * 3600 * 1000; }
      state.cards[cardId] = c;
      if (isNew) { state.xp += 8; state.coins += 3; }
      checkBadges();
      save();
      return isNew;
    },

    recordAnswer: function (cardId, isRight, lessonId, qIndex, combo) {
      var c = state.cards[cardId] || { seen: true, right: 0, wrong: 0, streak: 0, level: 1, next: 0 };
      c.seen = true;
      if (isRight) {
        c.right++;
        c.streak++;
        if (c.streak >= 3 || (c.right >= 3 && c.right >= c.wrong * 2)) c.level = 3;
        else if (c.right >= 1) c.level = Math.max(c.level, 2);
        c.next = Date.now() + SRS_HOURS[c.level] * 3600 * 1000;
        if (combo > state.bestCombo) state.bestCombo = combo;
        // remove from mistakes if present
        state.mistakes = state.mistakes.filter(function (m) { return !(m.lessonId === lessonId && m.qIndex === qIndex); });
      } else {
        c.wrong++;
        c.streak = 0;
        c.level = 1;
        c.next = Date.now() + 10 * 60 * 1000; // review soon
        if (lessonId != null && qIndex != null) {
          var exists = state.mistakes.some(function (m) { return m.lessonId === lessonId && m.qIndex === qIndex; });
          if (!exists) state.mistakes.push({ lessonId: lessonId, qIndex: qIndex, k: cardId, ts: Date.now() });
        }
      }
      state.cards[cardId] = c;
      checkBadges();
      save();
    },

    setLessonExplore: function (lessonId) {
      var L = state.lessons[lessonId] || { explore: false, stars: 0, explain: false };
      L.explore = true;
      state.lessons[lessonId] = L;
      save();
    },

    setLessonStars: function (lessonId, stars) {
      var L = state.lessons[lessonId] || { explore: false, stars: 0, explain: false };
      if (stars > L.stars) L.stars = stars;
      state.lessons[lessonId] = L;
      save();
    },

    setLessonExplain: function (lessonId) {
      var L = state.lessons[lessonId] || { explore: false, stars: 0, explain: false };
      var first = !L.explain;
      L.explain = true;
      state.lessons[lessonId] = L;
      if (first) { state.xp += 35; state.coins += 20; }
      checkBadges();
      save();
      return first;
    },

    recordBossWin: function (unitId, hpLeft) {
      var b = state.bosses[unitId] || { wins: 0, bestHp: 0 };
      b.wins++;
      if (hpLeft > b.bestHp) b.bestHp = hpLeft;
      state.bosses[unitId] = b;
      checkBadges();
      save();
    },

    recordMapBest: function (score) {
      if (score > state.mapBest) state.mapBest = score;
      checkBadges();
      save();
    },

    cardLevel: function (cardId) {
      return (state.cards[cardId] && state.cards[cardId].level) || 0;
    },

    dueCardIds: function () {
      var now = Date.now(), out = [];
      for (var id in state.cards) {
        var c = state.cards[id];
        if (c.seen && c.level < 3 && (!c.next || c.next <= now)) out.push(id);
      }
      return out;
    },

    buyItem: function (itemId) {
      var it = ITEMS.filter(function (x) { return x.id === itemId; })[0];
      if (!it || state.owned.indexOf(itemId) >= 0 || state.coins < it.price) return false;
      state.coins -= it.price;
      state.owned.push(itemId);
      if (state.equipped.length < 3) state.equipped.push(itemId);
      save();
      return true;
    },

    toggleEquip: function (itemId) {
      if (state.owned.indexOf(itemId) < 0) return;
      var i = state.equipped.indexOf(itemId);
      if (i >= 0) state.equipped.splice(i, 1);
      else {
        if (state.equipped.length >= 3) state.equipped.shift();
        state.equipped.push(itemId);
      }
      save();
    },

    setPet: function (petId) { state.pet = petId; save(); },
    setName: function (n) { state.name = (n || '小探险家').trim().slice(0, 12) || '小探险家'; save(); },
    setMuted: function (m) { state.muted = !!m; if (G.sfx) G.sfx.setMuted(state.muted); save(); },

    exportSave: function () { return JSON.stringify(state); },
    importSave: function (jsonStr) {
      var parsed = JSON.parse(jsonStr);
      if (!parsed || typeof parsed !== 'object' || !parsed.cards) throw new Error('无效存档');
      var def = defaultState();
      for (var k in def) if (parsed[k] !== undefined) def[k] = parsed[k];
      state = def;
      save();
    },
    reset: function () { state = defaultState(); save(); }
  };
})();
