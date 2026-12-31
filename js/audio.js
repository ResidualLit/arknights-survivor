window.ARK = window.ARK || {};

window.ARK.Audio = (function () {
  let ctx = null;
  let muted = false;
  let sfxVol = 0.8;
  let bgmVol = 0.45;
  let bgmMode = null; // null | 'battle' | 'boss'
  let bgmTimer = null;
  let bgmStep = 0;

  try {
    const savedSfx = parseFloat(localStorage.getItem('ark_sfx_vol_v1'));
    if (!Number.isNaN(savedSfx)) sfxVol = Math.max(0, Math.min(1, savedSfx));
    const savedBgm = parseFloat(localStorage.getItem('ark_bgm_vol_v1'));
    if (!Number.isNaN(savedBgm)) bgmVol = Math.max(0, Math.min(1, savedBgm));
  } catch (e) {}

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (sfxVol <= 0.01) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
    }
    const peak = Math.max(0.0002, (vol || 0.08) * sfxVol);
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function bgmNote(freq, dur, type, vol, cutoff) {
    if (muted || bgmVol <= 0.01 || document.hidden) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const filter = c.createBiquadFilter();
    const gain = c.createGain();
    osc.type = type || 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff || 900, now);
    const peak = Math.max(0.0002, vol * bgmVol);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  // Dark D-minor Arknights-style industrial pulse
  const BATTLE_BASS = [73.42, 0, 73.42, 73.42, 58.27, 0, 65.41, 0, 73.42, 0, 87.31, 0, 58.27, 0, 55.0, 0];
  const BATTLE_ARP = [293.66, 0, 349.23, 0, 440.0, 0, 329.63, 0, 293.66, 0, 0, 261.63, 220.0, 0, 261.63, 0];
  const BOSS_BASS = [73.42, 73.42, 146.83, 73.42, 58.27, 58.27, 116.54, 58.27, 65.41, 65.41, 130.81, 65.41, 82.41, 0, 55.0, 82.41];
  const BOSS_ARP = [440.0, 523.25, 440.0, 349.23, 466.16, 440.0, 349.23, 293.66, 523.25, 440.0, 392.0, 329.63, 440.0, 0, 554.37, 587.33];

  function scheduleBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    if (!bgmMode) return;
    const stepMs = bgmMode === 'boss' ? 110 : 134; // ~136 BPM boss / ~112 BPM battle (16th notes)
    bgmTimer = setInterval(() => {
      if (!bgmMode || muted || bgmVol <= 0.01 || document.hidden) return;
      const i = bgmStep % 16;
      const bass = bgmMode === 'boss' ? BOSS_BASS[i] : BATTLE_BASS[i];
      const arp = bgmMode === 'boss' ? BOSS_ARP[i] : BATTLE_ARP[i];
      if (bass > 0) bgmNote(bass, bgmMode === 'boss' ? 0.12 : 0.16, 'sawtooth', bgmMode === 'boss' ? 0.075 : 0.06, bgmMode === 'boss' ? 420 : 280);
      if (arp > 0) bgmNote(arp, bgmMode === 'boss' ? 0.10 : 0.14, 'triangle', bgmMode === 'boss' ? 0.036 : 0.028, bgmMode === 'boss' ? 1800 : 1150);
      // Subtle industrial hi-hat tick on off-beats
      if (i % 2 === 1) bgmNote(bgmMode === 'boss' ? 2400 : 1900, 0.025, 'square', bgmMode === 'boss' ? 0.010 : 0.006, 3600);
      bgmStep++;
    }, stepMs);
  }

  return {
    isMuted: () => muted,
    toggleMute: () => {
      muted = !muted;
      return muted;
    },
    getSfxVolume: () => sfxVol,
    setSfxVolume: (v) => {
      sfxVol = Math.max(0, Math.min(1, Number(v) || 0));
      try { localStorage.setItem('ark_sfx_vol_v1', String(sfxVol)); } catch (e) {}
    },
    getBgmVolume: () => bgmVol,
    setBgmVolume: (v) => {
      bgmVol = Math.max(0, Math.min(1, Number(v) || 0));
      try { localStorage.setItem('ark_bgm_vol_v1', String(bgmVol)); } catch (e) {}
    },
    startBgm: (mode) => {
      bgmMode = mode === 'boss' ? 'boss' : 'battle';
      bgmStep = 0;
      scheduleBgm();
    },
    setBgmMode: (mode) => {
      const next = mode === 'boss' ? 'boss' : 'battle';
      if (bgmMode === next) return;
      bgmMode = next;
      scheduleBgm();
    },
    stopBgm: () => {
      bgmMode = null;
      if (bgmTimer) {
        clearInterval(bgmTimer);
        bgmTimer = null;
      }
    },
    click: () => tone(520, 0.05, 'sine', 0.05, 680),
    shoot: () => tone(380, 0.04, 'triangle', 0.02, 180),
    hit: () => tone(150, 0.06, 'sawtooth', 0.03, 90),
    pickup: () => {
      tone(660, 0.07, 'sine', 0.045, 920);
    },
    ingot: () => {
      tone(880, 0.06, 'triangle', 0.055, 1180);
      setTimeout(() => tone(1180, 0.09, 'sine', 0.045, 1520), 45);
    },
    levelUp: () => {
      tone(440, 0.12, 'triangle', 0.08, 440);
      setTimeout(() => tone(554, 0.12, 'triangle', 0.08, 554), 80);
      setTimeout(() => tone(659, 0.16, 'triangle', 0.09, 659), 160);
      setTimeout(() => tone(880, 0.25, 'sine', 0.09, 880), 240);
    },
    skill: () => {
      tone(220, 0.22, 'sawtooth', 0.09, 660);
      setTimeout(() => tone(520, 0.35, 'square', 0.05, 140), 110);
    },
    bossWarn: () => {
      for (let i = 0; i < 3; i++) {
        setTimeout(() => tone(180, 0.26, 'sawtooth', 0.09, 130), i * 320);
      }
    },
    clear: () => {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => tone(f, 0.28, 'triangle', 0.08, f * 1.01), i * 110);
      });
    },
    fail: () => {
      [330, 277, 220, 146].forEach((f, i) => {
        setTimeout(() => tone(f, 0.26, 'sawtooth', 0.07, f * 0.9), i * 130);
      });
    },
    dash: () => tone(520, 0.12, 'sine', 0.06, 160),
    explosion: () => tone(120, 0.22, 'sawtooth', 0.08, 45),
    magnet: () => {
      [520, 680, 880, 1180].forEach((f, i) => {
        setTimeout(() => tone(f, 0.12, 'sine', 0.06, f * 1.12), i * 55);
      });
    },
    nuke: () => {
      tone(200, 0.35, 'sawtooth', 0.11, 42);
      setTimeout(() => tone(980, 0.35, 'triangle', 0.06, 180), 60);
    },
    chest: () => {
      [523, 659, 784, 988, 1046].forEach((f, i) => {
        setTimeout(() => tone(f, 0.24, 'triangle', 0.09, f * 1.02), i * 90);
      });
    }
  };
})();
