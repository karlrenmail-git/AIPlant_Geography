(function () {
  var G = window.GEO = window.GEO || {};
  var actx = null;
  var muted = false;

  function ctx() {
    if (muted) return null;
    if (!actx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) actx = new AC();
    }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }

  function tone(freq, dur, type, vol, delay) {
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
})();
