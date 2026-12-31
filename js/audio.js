window.ARK = window.ARK || {};

window.ARK.Audio = (function () {
  let ctx = null;
  let muted = false;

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
    gain.gain.setValueAtTime(vol || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    isMuted: () => muted,
    toggleMute: () => {
      muted = !muted;
      return muted;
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
