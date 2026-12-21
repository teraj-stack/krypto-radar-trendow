(function () {
  if (typeof window === 'undefined' || window.__krHapticSoundInit) return;
  window.__krHapticSoundInit = true;

  var PROFILES = {
    'satin-tick-4ms': { label: 'Satynowy Mikro-Tik (4 ms)', downHz: 112, downSnap: 3450, upHz: 64, upSnap: 2550, decayMs: 4, vib: 3, mode: 'satin4ms' },
    'crystal-double-glass': { label: 'Podwójny Impuls Szklany', downHz: 168, downSnap: 1380, upHz: 214, upSnap: 1840, decayMs: 46, vib: 6, mode: 'double-crystal' },
    'abs-plastic-mouse': { label: 'Plastik ABS (Myszka)', downHz: 280, downSnap: 3250, upHz: 340, upSnap: 2450, decayMs: 7, vib: 5, mode: 'abs' },
    'mouse-aluglass': { label: 'Mysz Aluminium & Szkło', downHz: 158, downSnap: 1840, upHz: 210, upSnap: 2280, decayMs: 11, vib: 5, mode: 'alu' },
    'sapphire-switch': { label: 'Szafir Zegarmistrzowski', downHz: 195, downSnap: 1560, upHz: 245, upSnap: 2340, decayMs: 44, vib: 4, mode: 'crystal' },
    'crystal-quartz': { label: 'Kwarcowy Detent / Szkło', downHz: 172, downSnap: 1280, upHz: 218, upSnap: 1920, decayMs: 52, vib: 6, mode: 'crystal' },
    'cnc-detent-hard': { label: 'Karbon / Metal CNC', downHz: 118, downSnap: 1080, upHz: 156, upSnap: 1460, decayMs: 9, vib: 7, mode: 'cnc' },
    'suede-soft': { label: 'Zamsz (Ciepły & Cichy)', downHz: 185, downSnap: 260, upHz: 210, upSnap: 290, decayMs: 42, vib: 4, mode: 'suede' },
    'off': { label: 'Wyciszony', downHz: 0, downSnap: 0, upHz: 0, upSnap: 0, decayMs: 0, vib: 0, mode: 'off' }
  };

  var DAMPING = {
    '1': { label: 'Suche Odbicie (0%)', dampFactor: 0.72, viscMs: 75 },
    '2': { label: 'Zrównoważone Szkło', dampFactor: 1.0, viscMs: 130 },
    '3': { label: 'Gęsty Opór CNC', dampFactor: 1.45, viscMs: 220 }
  };

  var STORAGE_SOUND = 'kr-haptic-sound-profile-v1';
  var STORAGE_DAMP = 'kr-haptic-damping-v1';
  var STORAGE_RIM = 'kr-haptic-horizon-rim-v1';

  var ac = null;
  var noiseBuffer = null;
  var wavCache = {};

  function getSoundId() {
    try {
      var saved = localStorage.getItem(STORAGE_SOUND);
      return saved && PROFILES[saved] ? saved : 'satin-tick-4ms';
    } catch (e) {
      return 'satin-tick-4ms';
    }
  }

  function getDampId() {
    try {
      var saved = localStorage.getItem(STORAGE_DAMP);
      return saved && DAMPING[saved] ? saved : '2';
    } catch (e) {
      return '2';
    }
  }

  function getHorizonRimEnabled() {
    try {
      var saved = localStorage.getItem(STORAGE_RIM);
      return saved !== '0';
    } catch (e) {
      return true;
    }
  }

  function routeMobileAudio() {
    try {
      if (navigator.audioSession && 'type' in navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
    } catch (e) {}
  }

  function unlockAc() {
    routeMobileAudio();
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ac) ac = new AudioCtx();
      if (ac.state === 'suspended') ac.resume().catch(function () {});
      return ac;
    } catch (e) {
      return null;
    }
  }

  ['mousedown', 'mouseup', 'click', 'touchend', 'keydown'].forEach(function (evt) {
    document.addEventListener(evt, unlockAc, { passive: true, capture: true });
  });

  function ensureAc() {
    try {
      var ctx = unlockAc();
      if (!ctx) return null;
      if (!noiseBuffer && ac) {
        var len = Math.floor(ac.sampleRate * 0.006);
        noiseBuffer = ac.createBuffer(1, len, ac.sampleRate);
        var d = noiseBuffer.getChannelData(0);
        for (var i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * 0.0008));
        }
      }
      return ac;
    } catch (e) {
      return null;
    }
  }

  function buildStrokeWav(snapFreq, bodyFreq, isUp) {
    var key = snapFreq + '_' + bodyFreq + '_' + (isUp ? 'u' : 'd');
    if (wavCache[key]) return wavCache[key];
    var sr = 22050;
    var durSec = isUp ? 0.008 : 0.014;
    var n = Math.floor(sr * durSec);
    var buf = new ArrayBuffer(44 + n * 2);
    var v = new DataView(buf);
    function ws(off, s) { for (var i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); }
    ws(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    ws(36, 'data'); v.setUint32(40, n * 2, true);

    var gainMult = isUp ? 0.55 : 0.88;
    for (var i = 0; i < n; i++) {
      var t = i / sr;
      var envShell = Math.exp(-t * 360);
      var envBody = Math.exp(-t * 480);
      var shell = Math.sin(2 * Math.PI * snapFreq * t) * 0.42 * envShell;
      var fifth = Math.sin(2 * Math.PI * (snapFreq * 1.5) * t) * 0.24 * envShell;
      var desk = Math.sin(2 * Math.PI * bodyFreq * t) * 0.22 * envBody;
      var sample = Math.max(-1, Math.min(1, (shell + fifth + desk) * gainMult));
      v.setInt16(44 + i * 2, Math.floor(sample * 32767), true);
    }
    var bytes = new Uint8Array(buf);
    var bin = '';
    for (var j = 0; j < bytes.length; j++) bin += String.fromCharCode(bytes[j]);
    var uri = 'data:audio/wav;base64,' + btoa(bin);
    wavCache[key] = uri;
    return uri;
  }

  function playStroke(phase, profileId) {
    var id = profileId || getSoundId();
    if (id === 'off') return;
    var spec = PROFILES[id] || PROFILES['satin-tick-4ms'];
    var damp = DAMPING[getDampId()] || DAMPING['2'];
    var isUp = phase === 'up';
    var snapFreq = isUp ? spec.upSnap : spec.downSnap;
    var bodyFreq = isUp ? spec.upHz : spec.downHz;
    var decaySec = ((spec.decayMs * damp.dampFactor) * (isUp ? 0.65 : 1)) / 1000;
    var level = isUp ? 0.56 : 1.0;

    if (!isUp && navigator.vibrate) {
      try { navigator.vibrate(spec.mode === 'double-crystal' ? [12, 16, 22] : spec.vib); } catch (e) {}
    }

    routeMobileAudio();

    var ctx = ensureAc();
    if (ctx) {
      try {
        var now = ctx.currentTime;
        if (spec.mode === 'satin4ms') {
          if (isUp) {
            if (noiseBuffer) {
              var uSrc = ctx.createBufferSource();
              uSrc.buffer = noiseBuffer;
              var uBp = ctx.createBiquadFilter();
              uBp.type = 'bandpass';
              uBp.frequency.setValueAtTime(2550, now);
              uBp.Q.setValueAtTime(1.75, now);
              var uGain = ctx.createGain();
              uGain.gain.setValueAtTime(0.22, now);
              uSrc.connect(uBp); uBp.connect(uGain); uGain.connect(ctx.destination);
              uSrc.start(now);
            }
            return;
          }
          var sBody = ctx.createOscillator();
          sBody.type = 'sine';
          sBody.frequency.setValueAtTime(112, now);
          sBody.frequency.exponentialRampToValueAtTime(64, now + 0.014);
          var sBG = ctx.createGain();
          sBG.gain.setValueAtTime(0.0001, now);
          sBG.gain.linearRampToValueAtTime(0.14, now + 0.001);
          sBG.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
          sBody.connect(sBG); sBG.connect(ctx.destination);
          sBody.start(now); sBody.stop(now + 0.019);

          if (noiseBuffer) {
            var n1 = ctx.createBufferSource();
            n1.buffer = noiseBuffer;
            var bp1 = ctx.createBiquadFilter();
            bp1.type = 'bandpass';
            bp1.frequency.setValueAtTime(3450, now);
            bp1.Q.setValueAtTime(2.2, now);
            var g1 = ctx.createGain();
            g1.gain.setValueAtTime(0.42, now);
            n1.connect(bp1); bp1.connect(g1); g1.connect(ctx.destination);
            n1.start(now);

            var n2 = ctx.createBufferSource();
            n2.buffer = noiseBuffer;
            var bp2 = ctx.createBiquadFilter();
            bp2.type = 'bandpass';
            bp2.frequency.setValueAtTime(1680, now);
            bp2.Q.setValueAtTime(1.7, now);
            var g2 = ctx.createGain();
            g2.gain.setValueAtTime(0.30, now);
            n2.connect(bp2); bp2.connect(g2); g2.connect(ctx.destination);
            n2.start(now);
          }
          return;
        }
        if (spec.mode === 'suede') {
          if (isUp) return;
          var mSuede = ctx.createOscillator();
          mSuede.type = 'sine';
          mSuede.frequency.setValueAtTime(195, now);
          mSuede.frequency.exponentialRampToValueAtTime(64, now + 0.042);
          var mLp = ctx.createBiquadFilter();
          mLp.type = 'lowpass';
          mLp.frequency.setValueAtTime(270, now);
          var mSG = ctx.createGain();
          mSG.gain.setValueAtTime(0.0001, now);
          mSG.gain.linearRampToValueAtTime(0.22, now + 0.003);
          mSG.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
          mSuede.connect(mLp); mLp.connect(mSG); mSG.connect(ctx.destination);
          mSuede.start(now); mSuede.stop(now + 0.052);
          return;
        }

        var isCrystal = spec.mode === 'crystal' || spec.mode === 'double-crystal';

        if (noiseBuffer && !isCrystal) {
          var nSrc = ctx.createBufferSource();
          nSrc.buffer = noiseBuffer;
          var hp = ctx.createBiquadFilter();
          hp.type = 'bandpass';
          hp.frequency.setValueAtTime(snapFreq, now);
          hp.Q.setValueAtTime(spec.mode === 'abs' ? 1.9 : 1.4, now);
          var nGain = ctx.createGain();
          nGain.gain.setValueAtTime((spec.mode === 'abs' ? 0.38 : 0.28) * level, now);
          nSrc.connect(hp);
          hp.connect(nGain);
          nGain.connect(ctx.destination);
          nSrc.start(now);
        }

        var sh = ctx.createOscillator();
        sh.type = spec.mode === 'cnc' ? 'triangle' : 'sine';
        sh.frequency.setValueAtTime(snapFreq, now);
        var shG = ctx.createGain();
        shG.gain.setValueAtTime(0.0001, now);
        shG.gain.linearRampToValueAtTime((isCrystal ? 0.24 : 0.14) * level, now + 0.0008);
        if (isCrystal) {
          shG.gain.linearRampToValueAtTime(0.09 * level, now + Math.max(0.012, decaySec * 0.36));
        }
        shG.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.006, decaySec));
        sh.connect(shG);
        shG.connect(ctx.destination);
        sh.start(now);
        sh.stop(now + decaySec + 0.006);

        if (isCrystal) {
          var fifth = ctx.createOscillator();
          fifth.type = 'sine';
          fifth.frequency.setValueAtTime(snapFreq * 1.5, now);
          var fifthG = ctx.createGain();
          fifthG.gain.setValueAtTime(0.0001, now);
          fifthG.gain.linearRampToValueAtTime(0.14 * level, now + 0.0007);
          fifthG.gain.linearRampToValueAtTime(0.05 * level, now + Math.max(0.010, decaySec * 0.3));
          fifthG.gain.exponentialRampToValueAtTime(0.0001, now + decaySec * 0.85);
          fifth.connect(fifthG);
          fifthG.connect(ctx.destination);
          fifth.start(now);
          fifth.stop(now + decaySec + 0.006);
        }

        if (spec.mode === 'double-crystal' && !isUp) {
          var t2 = now + 0.026;
          var d1 = ctx.createOscillator();
          var d2 = ctx.createOscillator();
          d1.type = 'sine'; d2.type = 'sine';
          d1.frequency.setValueAtTime(1640, t2);
          d2.frequency.setValueAtTime(2460, t2);
          var dg1 = ctx.createGain();
          var dg2 = ctx.createGain();
          dg1.gain.setValueAtTime(0.0001, t2);
          dg1.gain.linearRampToValueAtTime(0.18, t2 + 0.0008);
          dg1.gain.linearRampToValueAtTime(0.07, t2 + 0.016);
          dg1.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.044);
          dg2.gain.setValueAtTime(0.0001, t2);
          dg2.gain.linearRampToValueAtTime(0.10, t2 + 0.0008);
          dg2.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.034);
          d1.connect(dg1); d2.connect(dg2);
          dg1.connect(ctx.destination); dg2.connect(ctx.destination);
          d1.start(t2); d2.start(t2);
          d1.stop(t2 + 0.048); d2.stop(t2 + 0.04);
        }

        var bd = ctx.createOscillator();
        bd.type = 'sine';
        bd.frequency.setValueAtTime(bodyFreq, now);
        var bdG = ctx.createGain();
        bdG.gain.setValueAtTime(0.0001, now);
        bdG.gain.linearRampToValueAtTime((isCrystal ? 0.14 : 0.22) * level, now + 0.0006);
        bdG.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(0.028, decaySec + 0.004));
        bd.connect(bdG);
        bdG.connect(ctx.destination);
        bd.start(now);
        bd.stop(now + Math.min(0.032, decaySec + 0.008));
      } catch (e) {}
    }

    try {
      var isTouchDevice = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
      var isSuspended = !ctx || ctx.state !== 'running';
      if (isTouchDevice || isSuspended) {
        var el = new Audio(buildStrokeWav(snapFreq, bodyFreq, isUp));
        el.setAttribute('playsinline', '');
        el.volume = isUp ? 0.42 : 0.65;
        var p = el.play();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
  }

  function applyViscosityCss(dampId) {
    var d = DAMPING[dampId || getDampId()] || DAMPING['2'];
    var dur = d.viscMs + 'ms';
    var rimOn = getHorizonRimEnabled();
    document.documentElement.style.setProperty('--kr-viscosity-ms', dur);
    document.documentElement.setAttribute('data-kr-rim', rimOn ? 'on' : 'off');
  }

  var activeBtnDown = null;
  var INTERACTIVE_SEL =
    'button, a[href], [role="button"], [role="tab"], summary, .btn, .btn-back, .nav-tab, .seg-btn, .tool-btn, .ind-stretch-btn, .mcap-pin-chip, .top8-row, .mcap-row, .anomaly-item-btn, .toggle-chip';

  document.addEventListener('pointerdown', function (e) {
    var target = e.target && e.target.closest ? e.target.closest(INTERACTIVE_SEL) : null;
    if (!target || target.closest('#krHapticWidget') || target.disabled) return;
    activeBtnDown = target;
    playStroke('down');
  }, { passive: true });

  document.addEventListener('pointerup', function () {
    if (!activeBtnDown) return;
    activeBtnDown = null;
    playStroke('up');
  }, { passive: true });

  document.addEventListener('pointercancel', function () {
    activeBtnDown = null;
  }, { passive: true });

  function mountWidget() {
    if (document.getElementById('krHapticWidget')) return;
    var wrap = document.createElement('div');
    wrap.id = 'krHapticWidget';
    wrap.setAttribute('aria-label', 'Wybór dźwięków kliknięć i fizyki przycisków 3D');

    var panel = document.createElement('div');
    panel.className = 'kr-haptic-panel';
    panel.style.display = 'none';

    var headerRow = document.createElement('div');
    headerRow.className = 'kr-haptic-header';
    var title = document.createElement('div');
    title.className = 'kr-haptic-title';
    title.textContent = 'Dźwięk Kliknięć + Fizyka 3D CNC';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'kr-haptic-close';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', 'Zamknij panel dźwięków');
    closeBtn.onclick = function () { panel.style.display = 'none'; };
    headerRow.appendChild(title);
    headerRow.appendChild(closeBtn);
    panel.appendChild(headerRow);

    var soundRow = document.createElement('div');
    soundRow.className = 'kr-haptic-chips';
    Object.keys(PROFILES).forEach(function (id) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'kr-haptic-chip';
      b.textContent = PROFILES[id].label;
      b.dataset.soundOpt = id;
      b.onpointerdown = function () {
        try { localStorage.setItem(STORAGE_SOUND, id); } catch (err) {}
        refreshState();
        playStroke('down', id);
      };
      b.onpointerup = function () {
        playStroke('up', id);
      };
      soundRow.appendChild(b);
    });
    panel.appendChild(soundRow);

    var dampLabel = document.createElement('div');
    dampLabel.className = 'kr-haptic-sub';
    dampLabel.textContent = 'Tłumienie przycisku 3D i krawędź świetlna:';
    panel.appendChild(dampLabel);

    var dampRow = document.createElement('div');
    dampRow.className = 'kr-haptic-chips';
    Object.keys(DAMPING).forEach(function (did) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'kr-haptic-chip';
      b.textContent = DAMPING[did].label;
      b.dataset.dampOpt = did;
      b.onpointerdown = function () {
        try { localStorage.setItem(STORAGE_DAMP, did); } catch (err) {}
        applyViscosityCss(did);
        refreshState();
        playStroke('down');
      };
      b.onpointerup = function () { playStroke('up'); };
      dampRow.appendChild(b);
    });

    var rimBtn = document.createElement('button');
    rimBtn.type = 'button';
    rimBtn.className = 'kr-haptic-chip';
    rimBtn.onclick = function () {
      try { localStorage.setItem(STORAGE_RIM, getHorizonRimEnabled() ? '0' : '1'); } catch (err) {}
      applyViscosityCss();
      refreshState();
      playStroke('down');
    };
    dampRow.appendChild(rimBtn);
    panel.appendChild(dampRow);

    var bar = document.createElement('div');
    bar.className = 'kr-haptic-bar';

    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'kr-haptic-pill';
    toggle.onpointerdown = function () { playStroke('down'); };
    toggle.onpointerup = function () { playStroke('up'); };
    toggle.onclick = function () {
      panel.style.display = panel.style.display === 'none' ? 'flex' : 'none';
    };

    var shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'kr-haptic-pill kr-haptic-share';
    shareBtn.textContent = '🔗 Kopiuj link';
    shareBtn.title = 'Skopiuj link aplikacji do wysłania znajomym (telefon / desktop)';
    shareBtn.onpointerdown = function () { playStroke('down'); };
    shareBtn.onpointerup = function () { playStroke('up'); };
    shareBtn.onclick = function () {
      var url = window.location.href;
      if (navigator.share) {
        navigator.share({ title: 'KryptoRadar PL', url: url }).catch(function () {});
        return;
      }
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function () {
          shareBtn.textContent = '✓ Skopiowano!';
          setTimeout(function () { shareBtn.textContent = '🔗 Kopiuj link'; }, 1600);
        }).catch(function () {});
      }
    };

    function refreshState() {
      var sid = getSoundId();
      var did = getDampId();
      var rimOn = getHorizonRimEnabled();
      toggle.textContent = (sid === 'off' ? '🔇 ' : '🔊 ') + PROFILES[sid].label;
      soundRow.querySelectorAll('[data-sound-opt]').forEach(function (btn) {
        var active = btn.dataset.soundOpt === sid;
        btn.classList.toggle('is-active-sound', active);
      });
      dampRow.querySelectorAll('[data-damp-opt]').forEach(function (btn) {
        var active = btn.dataset.dampOpt === did;
        btn.classList.toggle('is-active-damp', active);
      });
      rimBtn.textContent = rimOn ? '✓ Krawędź 3D: Wł.' : 'Krawędź 3D: Wył.';
      rimBtn.classList.toggle('is-active-rim', rimOn);
    }

    refreshState();
    applyViscosityCss();
    bar.appendChild(toggle);
    bar.appendChild(shareBtn);
    wrap.appendChild(panel);
    wrap.appendChild(bar);
    document.body.appendChild(wrap);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountWidget);
  } else {
    mountWidget();
  }
})();
