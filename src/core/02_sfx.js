(function () {
  var G = window.GEO = window.GEO || {};
  var actx = null;
  var muted = false;

  function ctx() {
    if (!actx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) actx = new AC();
    }
    if (actx && actx.state === 'suspended') {
      try { actx.resume(); } catch (e) {}
    }
    return actx;
  }

  function tone(freq, dur, type, vol, delay) {
    if (muted) return;
    var c = ctx(); if (!c) return;
    var t = c.currentTime + (delay || 0);
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.14, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  G.sfx = {
    isMuted: function () { return muted; },
    setMuted: function (m) { muted = !!m; },
    click: function () { tone(620, 0.06, 'triangle', 0.09); },
    flip: function () { tone(440, 0.07, 'sine', 0.08); tone(660, 0.09, 'sine', 0.08, 0.05); },
    correct: function (combo) {
      var boost = Math.min(combo || 0, 8) * 35;
      tone(523 + boost, 0.12, 'triangle', 0.14, 0);
      tone(659 + boost, 0.14, 'triangle', 0.14, 0.08);
      tone(784 + boost, 0.18, 'triangle', 0.15, 0.16);
    },
    wrong: function () {
      tone(280, 0.14, 'sawtooth', 0.08, 0);
      tone(210, 0.22, 'sawtooth', 0.08, 0.11);
    },
    coin: function () {
      tone(988, 0.08, 'sine', 0.12, 0);
      tone(1319, 0.18, 'sine', 0.13, 0.07);
    },
    hit: function () {
      tone(180, 0.12, 'square', 0.12, 0);
      tone(120, 0.15, 'sawtooth', 0.10, 0.06);
    },
    win: function () {
      var notes = [523, 659, 784, 1046];
      for (var i = 0; i < notes.length; i++) tone(notes[i], 0.22, 'triangle', 0.14, i * 0.1);
    },
    levelUp: function () {
      var notes = [523, 587, 659, 784, 880, 1046];
      for (var i = 0; i < notes.length; i++) tone(notes[i], 0.2, 'sine', 0.14, i * 0.08);
    }
  };

  // =========================================================================
  // Gentle Offline Background Music (Web Audio API Music-Box & Soft Pad)
  // =========================================================================
  var bgmEnabled = true;
  var bgmRunning = false;
  var bgmTimer = null;
  var bgmMaster = null;
  var bgmDucked = false;
  var stepIdx = 0;

  // Soothing 32-step C-major pentatonic music-box lullaby (Hz; 0 = rest)
  var MELODY = [
    523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 523.25,
    440.00, 0, 523.25, 659.25, 587.33, 0, 0, 0,
    523.25, 0, 659.25, 783.99, 880.00, 0, 783.99, 659.25,
    587.33, 0, 659.25, 523.25, 523.25, 0, 0, 0
  ];
  var CHORDS = [
    [261.63, 329.63, 392.00], // C
    [220.00, 261.63, 329.63], // Am
    [174.61, 261.63, 349.23], // F
    [196.00, 246.94, 293.66]  // G
  ];

  function ensureBgmBus() {
    var c = ctx(); if (!c) return null;
    if (!bgmMaster) {
      bgmMaster = c.createGain();
      bgmMaster.gain.value = 0.0001;
      var lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      bgmMaster.connect(lp);
      lp.connect(c.destination);
    }
    return bgmMaster;
  }

  function updateBgmGain() {
    if (!bgmMaster || !actx) return;
    var target = (!bgmEnabled || !bgmRunning) ? 0.0001 : (bgmDucked ? 0.015 : 0.055);
    try {
      bgmMaster.gain.cancelScheduledValues(actx.currentTime);
      bgmMaster.gain.setTargetAtTime(target, actx.currentTime, 0.18);
    } catch (e) {}
  }

  function playSoftNote(freq, dur, vol, type) {
    var c = ctx(); var bus = ensureBgmBus();
    if (!c || !bus) return;
    var t = c.currentTime;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function bgmTick() {
    if (!bgmEnabled || !bgmRunning) return;
    var i = stepIdx % MELODY.length;
    var m = MELODY[i];
    if (m > 0) {
      playSoftNote(m, 1.35, 0.55, 'sine');
      playSoftNote(m * 2, 0.6, 0.08, 'triangle');
    }
    if (i % 8 === 0) {
      var ch = CHORDS[Math.floor(i / 8) % CHORDS.length];
      for (var k = 0; k < ch.length; k++) {
        playSoftNote(ch[k], 3.4, 0.18, 'sine');
      }
    }
    stepIdx++;
  }

  function startBgmLoop() {
    if (!bgmEnabled || bgmRunning) return;
    var c = ctx(); if (!c) return;
    ensureBgmBus();
    bgmRunning = true;
    updateBgmGain();
    bgmTick();
    bgmTimer = setInterval(bgmTick, 460);
  }

  function stopBgmLoop() {
    bgmRunning = false;
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    updateBgmGain();
  }

  function onFirstGesture() {
    if (bgmEnabled && !bgmRunning) startBgmLoop();
    document.removeEventListener('pointerdown', onFirstGesture, true);
    document.removeEventListener('keydown', onFirstGesture, true);
  }
  document.addEventListener('pointerdown', onFirstGesture, true);
  document.addEventListener('keydown', onFirstGesture, true);

  G.bgm = {
    isEnabled: function () { return bgmEnabled; },
    setEnabled: function (on) {
      bgmEnabled = !!on;
      if (bgmEnabled) startBgmLoop();
      else stopBgmLoop();
    },
    setDuck: function (d) { bgmDucked = !!d; updateBgmGain(); }
  };

  // =========================================================================
  // Gentle Female Chinese Voice Read-Aloud (Web Speech API, Click-to-Play)
  // =========================================================================
  var synth = window.speechSynthesis || null;
  var ttsEnabled = true;
  var preferredVoiceName = '';
  var ttsRate = 0.95;
  var pickedVoice = null;
  var activeBtn = null;

  function isNaturalVoice(v) {
    var n = (v && v.name || '').toLowerCase();
    return n.indexOf('natural') >= 0 || n.indexOf('neural') >= 0 || n.indexOf('enhanced') >= 0 ||
      n.indexOf('premium') >= 0 || n.indexOf('google') >= 0 || n.indexOf('siri') >= 0;
  }

  function scoreVoice(v) {
    var lang = (v.lang || '').toLowerCase().replace('_', '-');
    if (lang.indexOf('zh') !== 0 && (v.name || '').indexOf('Chinese') < 0 && (v.name || '').indexOf('中文') < 0 && (v.name || '').indexOf('普通话') < 0) return -1;
    var name = (v.name || '').toLowerCase();
    var online = navigator.onLine !== false;
    var s = 10;
    if (lang === 'zh-cn' || lang === 'zh-hans-cn') s += 30;
    else if (lang.indexOf('zh-tw') === 0 || lang.indexOf('zh-hk') === 0) s += 8;

    // Strongly prioritize modern Natural / Neural / Enhanced voices when online
    if (isNaturalVoice(v)) s += online ? 90 : (v.localService ? 90 : -50);
    if (!online && !v.localService) s -= 100;

    // Prefer gentle female Chinese voices
    var femKeys = ['xiaoxiao', 'xiaoyi', 'xiaohan', 'xiaochen', 'xiaomeng', 'xiaoxuan', 'tingting', 'ting-ting', 'meijia', 'google 普通话', 'huihui', 'yaoyao', 'lili', 'shelley', 'flo', 'female', '女', '晓晓', '晓伊', '婷婷', '慧慧', '瑶瑶'];
    for (var i = 0; i < femKeys.length; i++) {
      if (name.indexOf(femKeys[i]) >= 0) { s += 60 - i; break; }
    }
    // Avoid clearly male voices
    var maleKeys = ['kangkang', 'yunxi', 'yunjian', 'yunyang', 'yunxia', 'danny', 'male', '男', '康康', '云希', '云健', '云扬'];
    for (var j = 0; j < maleKeys.length; j++) {
      if (name.indexOf(maleKeys[j]) >= 0) { s -= 90; break; }
    }
    return s;
  }

  function listChineseVoices() {
    if (!synth || !synth.getVoices) return [];
    var vs = synth.getVoices() || [];
    var arr = [];
    for (var i = 0; i < vs.length; i++) {
      var sc = scoreVoice(vs[i]);
      if (sc >= 0) arr.push({ voice: vs[i], score: sc, natural: isNaturalVoice(vs[i]) });
    }
    arr.sort(function (a, b) { return b.score - a.score; });
    return arr;
  }

  function pickVoice() {
    var list = listChineseVoices();
    if (!list.length) { pickedVoice = null; return null; }
    if (preferredVoiceName) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].voice.name === preferredVoiceName) {
          pickedVoice = list[i].voice;
          return pickedVoice;
        }
      }
    }
    pickedVoice = list[0].voice;
    return pickedVoice;
  }

  if (synth) {
    pickVoice();
    if (typeof synth.onvoiceschanged !== 'undefined') {
      synth.onvoiceschanged = pickVoice;
    }
  }

  function clearActiveBtn() {
    if (activeBtn) {
      activeBtn.classList.remove('is-speaking');
      if (activeBtn.dataset.origLabel) activeBtn.textContent = activeBtn.dataset.origLabel;
      activeBtn = null;
    }
  }

  function cleanText(text) {
    return String(text || '')
      .replace(/___/g, '，空，')
      .replace(/[^\u4e00-\u9fa5a-zA-Z0-9，。！？；：、（）℃°%\-\.\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  G.tts = {
    supported: function () { return !!synth; },
    isEnabled: function () { return ttsEnabled; },
    setEnabled: function (on) {
      ttsEnabled = !!on;
      document.body.classList.toggle('tts-off', !ttsEnabled);
      if (!ttsEnabled) G.tts.stop();
    },
    listVoices: listChineseVoices,
    getVoiceName: function () { var v = pickVoice(); return preferredVoiceName || (v ? v.name : ''); },
    setVoiceName: function (name) { preferredVoiceName = name || ''; pickVoice(); },
    getRate: function () { return ttsRate; },
    setRate: function (r) { ttsRate = Math.max(0.7, Math.min(1.25, +r || 0.95)); },
    stop: function () {
      if (synth) { try { synth.cancel(); } catch (e) {} }
      clearActiveBtn();
      G.bgm.setDuck(false);
    },
    speak: function (text, btnEl, overrideVoice) {
      if (!synth || (!ttsEnabled && !overrideVoice)) return;
      if (btnEl && activeBtn === btnEl && synth.speaking) {
        G.tts.stop();
        return;
      }
      G.tts.stop();
      var cleaned = cleanText(text);
      if (!cleaned) return;

      var u = new SpeechSynthesisUtterance(cleaned);
      var v = overrideVoice || pickVoice();
      if (v) u.voice = v;
      u.lang = (v && v.lang) || 'zh-CN';
      u.rate = ttsRate;
      u.pitch = (v && isNaturalVoice(v)) ? 1.0 : 1.04;
      u.volume = 1.0;

      if (btnEl) {
        activeBtn = btnEl;
        if (!btnEl.dataset.origLabel) btnEl.dataset.origLabel = btnEl.textContent;
        btnEl.classList.add('is-speaking');
        btnEl.textContent = '⏹ 停止';
      }
      G.bgm.setDuck(true);

      u.onend = function () { clearActiveBtn(); G.bgm.setDuck(false); };
      u.onerror = function () { clearActiveBtn(); G.bgm.setDuck(false); };
      try { synth.speak(u); } catch (e) { clearActiveBtn(); G.bgm.setDuck(false); }
    },
    makeBtn: function (getText, label) {
      var b = G.util.el('button', 'btn-tts', label || '🔊 朗读');
      b.type = 'button';
      b.title = '点击朗读语音';
      b.onclick = function (e) {
        e.stopPropagation();
        var txt = typeof getText === 'function' ? getText() : getText;
        G.tts.speak(txt, b);
      };
      return b;
    }
  };
})();
