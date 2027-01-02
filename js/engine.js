window.ARK = window.ARK || {};

window.ARK.Engine = (function () {
  const TIMELINE = {
    enc1: 90,
    shop1: 150,
    midBoss: 210,
    enc2: 270,
    shop2: 345,
    enc3: 405,
    boss: 480
  };

  // Balance knobs (see DESIGN.md §4): the run should end with a build that is strong but
  // not unkillable, so the relic pile is capped and the late wave curve stays dense.
  // 双轨卡池：支援位 maxSupports（默认 6），战术位 RELIC_CAP（20 → 局外升到 30）——两轨都满了以后
  // 升级只出属性补给，逼玩家在"要谁上场"和"要哪件藏品"之间做取舍。
  // 战术位放宽到 20 后，单件藏品普遍给的是个位数小幅加成（普通物资），真正超模的 SR 极难抽到，
  // 因此"多带几件"不等于"变无敌"。
  const RELIC_CAP = 20;

  // 战术位上限：基础 20 + 局外「战术位扩容」+ 危机合约「战术紧缩」等词条修正
  function relicCap() {
    const base = RELIC_CAP + ((state && state.relicSlots) || 0);
    return Math.max(2, base);
  }
  // 「禁疗条款」合约要拦住的支援干员（有治疗/守护职责的那些）
  const HEALER_IDS = ['saria', 'ptilopsis', 'skalter', 'kaltsit', 'suzuran']; 

  let canvas = null;
  let ctx = null;
  let rafId = null;
  let lastTs = 0;
  let uiCallbacks = {};
  let vignetteCache = null; // cached low-HP vignette gradient, rebuilt on resize only

  // Input
  const keys = {};
  const RUN_SAVE_KEY = 'ark_run_save_v1';
  let liteMode = false;
  let autoSkill = false;
  let mouseFollow = false;
  let mouseScreenX = 0;
  let mouseScreenY = 0;
  let touchCtrlMode = 'dpad'; // 'dpad' | 'follow' | 'joy'
  const touchJoy = {
    active: false,
    mode: null,
    id: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0
  };
  const touchFollow = {
    active: false,
    mode: null,
    id: null,
    screenX: 0,
    screenY: 0
  };
  let joyZone = null;
  let joyBase = null;
  let joyKnob = null;
  let dpadEl = null;
  let dpadDirs = {};

  function setTouchCtrlMode(mode) {
    if (mode !== 'dpad' && mode !== 'follow' && mode !== 'joy') return;
    touchCtrlMode = mode;
    resetTouchJoy();
  }

  function getTouchCtrlMode() {
    return touchCtrlMode;
  }

  function updateDpadHighlight(ux, uy) {
    if (dpadDirs.up) dpadDirs.up.classList.toggle('active', uy < -0.35);
    if (dpadDirs.down) dpadDirs.down.classList.toggle('active', uy > 0.35);
    if (dpadDirs.left) dpadDirs.left.classList.toggle('active', ux < -0.35);
    if (dpadDirs.right) dpadDirs.right.classList.toggle('active', ux > 0.35);
  }

  function updateDpadFromPoint(clientX, clientY) {
    if (!dpadEl) return;
    const rect = dpadEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    const d = Math.hypot(rawDx, rawDy);
    if (d < 10) {
      touchJoy.dx = 0;
      touchJoy.dy = 0;
      updateDpadHighlight(0, 0);
      return;
    }
    const snap = Math.round(Math.atan2(rawDy, rawDx) / (Math.PI / 4)) * (Math.PI / 4);
    const ux = Math.cos(snap);
    const uy = Math.sin(snap);
    touchJoy.dx = Math.abs(ux) < 0.05 ? 0 : ux;
    touchJoy.dy = Math.abs(uy) < 0.05 ? 0 : uy;
    updateDpadHighlight(touchJoy.dx, touchJoy.dy);
  }

  function updateJoyVisual(ox, oy, kx, ky, isActive) {
    if (!joyBase || !joyKnob) return;
    joyBase.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
    joyKnob.style.transform = `translate3d(${kx}px, ${ky}px, 0)`;
    joyBase.classList.toggle('active', !!isActive);
  }

  function positionJoyIdle() {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    const ox = Math.max(96, Math.min(136, w * 0.16));
    const oy = h - Math.max(88, Math.min(118, h * 0.22));
    touchJoy.originX = ox;
    touchJoy.originY = oy;
    updateJoyVisual(ox, oy, 0, 0, false);
  }

  function resetTouchJoy() {
    touchJoy.active = false;
    touchJoy.mode = null;
    touchJoy.id = null;
    touchJoy.dx = 0;
    touchJoy.dy = 0;
    touchFollow.active = false;
    touchFollow.mode = null;
    touchFollow.id = null;
    updateDpadHighlight(0, 0);
    positionJoyIdle();
  }

  // Game state
  let state = null;

  // Cached CanvasPattern instances - rebuilding a pattern every frame is costly
  const patCache = { map: null, mapKey: '', wall: null, wallKey: '', tintSrc: '', tintCanvas: null };

  // Chest candidates waiting for the player to pick (nothing is granted until then)
  let pendingChest = null;

  function init(canvasEl, callbacks) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    uiCallbacks = callbacks || {};
    joyZone = document.getElementById('touch-joy-zone');
    joyBase = document.getElementById('touch-joy-base');
    joyKnob = document.getElementById('touch-joy-knob');
    dpadEl = document.getElementById('touch-dpad');
    if (dpadEl) {
      dpadDirs = {
        up: dpadEl.querySelector('.dpad-up'),
        down: dpadEl.querySelector('.dpad-down'),
        left: dpadEl.querySelector('.dpad-left'),
        right: dpadEl.querySelector('.dpad-right')
      };
    }
    resize();
    positionJoyIdle();
    window.addEventListener('resize', resize);

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      keys[code] = true;
      if (!state || !state.running) return;

      if (code === 'Space') {
        e.preventDefault();
        if (!state.paused && !state.ended) tryCastSkill();
      } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
        e.preventDefault();
        if (!state.paused && !state.ended) tryDash();
      } else if (code === 'KeyP' || code === 'Escape') {
        if (!state.ended && uiCallbacks.onTogglePause) {
          uiCallbacks.onTogglePause();
        }
      } else if (code === 'KeyM') {
        toggleMouseFollow();
      }
    });

    window.addEventListener('keyup', (e) => {
      keys[e.code] = false;
    });

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      mouseScreenX = e.clientX - rect.left;
      mouseScreenY = e.clientY - rect.top;
    });

    canvas.addEventListener('contextmenu', (e) => {
      if (state && state.running && !state.paused && !state.ended) {
        e.preventDefault();
        tryDash();
      }
    });

    // Dedicated DOM Virtual Joystick:
    // - Native TouchEvent on touchscreens (immune to pointercancel/lostpointercapture & blocks horizontal swipe-back)
    // - PointerEvent strictly for mouse/pen testing
    const JOY_MAX_R = 48;
    const JOY_FOLLOW_R = 72;
    const JOY_DEAD = 3;

    function updateJoyFromPoint(clientX, clientY) {
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      let rawDx = clientX - touchJoy.originX;
      let rawDy = clientY - touchJoy.originY;
      let d = Math.hypot(rawDx, rawDy);
      if (d > JOY_FOLLOW_R) {
        const nx0 = rawDx / d;
        const ny0 = rawDy / d;
        touchJoy.originX = Math.max(88, Math.min(w * 0.55, clientX - nx0 * JOY_FOLLOW_R));
        touchJoy.originY = Math.max(76, Math.min(h - 68, clientY - ny0 * JOY_FOLLOW_R));
        rawDx = clientX - touchJoy.originX;
        rawDy = clientY - touchJoy.originY;
        d = Math.hypot(rawDx, rawDy);
      }
      if (d < JOY_DEAD) {
        touchJoy.dx = 0;
        touchJoy.dy = 0;
        updateJoyVisual(touchJoy.originX, touchJoy.originY, 0, 0, true);
      } else {
        const nx = rawDx / d;
        const ny = rawDy / d;
        const mag = Math.min(1, (d - JOY_DEAD) / (JOY_MAX_R - JOY_DEAD));
        touchJoy.dx = nx * mag;
        touchJoy.dy = ny * mag;
        const clamped = Math.min(d, JOY_MAX_R);
        updateJoyVisual(touchJoy.originX, touchJoy.originY, nx * clamped, ny * clamped, true);
      }
    }

    if (dpadEl) {
      dpadEl.addEventListener('touchstart', (e) => {
        if (touchCtrlMode !== 'dpad') return;
        if (!state || !state.running || state.paused || state.ended) return;
        e.preventDefault();
        if (uiCallbacks.onTouchDetected) uiCallbacks.onTouchDetected();
        const t = e.changedTouches && e.changedTouches[0];
        if (!t) return;
        touchJoy.active = true;
        touchJoy.mode = 'dpad-touch';
        touchJoy.id = t.identifier;
        updateDpadFromPoint(t.clientX, t.clientY);
      }, { passive: false });

      dpadEl.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch' || touchCtrlMode !== 'dpad') return;
        if (!state || !state.running || state.paused || state.ended) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        try { dpadEl.setPointerCapture(e.pointerId); } catch (err) {}
        touchJoy.active = true;
        touchJoy.mode = 'dpad-pointer';
        touchJoy.id = e.pointerId;
        updateDpadFromPoint(e.clientX, e.clientY);
      });

      dpadEl.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch' || !touchJoy.active || touchJoy.mode !== 'dpad-pointer' || e.pointerId !== touchJoy.id) return;
        if (!state || !state.running || state.paused || state.ended) {
          resetTouchJoy();
          return;
        }
        e.preventDefault();
        updateDpadFromPoint(e.clientX, e.clientY);
      });

      const endPointerDpad = (e) => {
        if (e && e.pointerType === 'touch') return;
        if (touchJoy.active && touchJoy.mode === 'dpad-pointer' && (!e || e.pointerId === touchJoy.id)) {
          resetTouchJoy();
        }
      };
      dpadEl.addEventListener('pointerup', endPointerDpad);
      dpadEl.addEventListener('pointercancel', endPointerDpad);
      dpadEl.addEventListener('lostpointercapture', endPointerDpad);
    }

    if (joyZone) {
      // Touch path (primary on phones & tablets)
      joyZone.addEventListener('touchstart', (e) => {
        if (touchCtrlMode !== 'joy') return;
        if (!state || !state.running || state.paused || state.ended) return;
        e.preventDefault();
        if (uiCallbacks.onTouchDetected) uiCallbacks.onTouchDetected();
        if (touchJoy.active && touchJoy.mode === 'touch') return;
        const t = e.changedTouches && e.changedTouches[0];
        if (!t) return;
        const w = window.innerWidth || 1280;
        const h = window.innerHeight || 720;
        const ox = Math.max(88, Math.min(w * 0.48, t.clientX));
        const oy = Math.max(76, Math.min(h - 68, t.clientY));
        touchJoy.active = true;
        touchJoy.mode = 'touch';
        touchJoy.id = t.identifier;
        touchJoy.originX = ox;
        touchJoy.originY = oy;
        touchJoy.dx = 0;
        touchJoy.dy = 0;
        updateJoyFromPoint(t.clientX, t.clientY);
      }, { passive: false });

      // Mouse/Pen fallback path (ignores touch so it never collides with TouchEvent)
      joyZone.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch' || touchCtrlMode !== 'joy') return;
        if (!state || !state.running || state.paused || state.ended) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (touchJoy.active) return;
        e.preventDefault();
        try {
          joyZone.setPointerCapture(e.pointerId);
        } catch (err) {}
        const w = window.innerWidth || 1280;
        const h = window.innerHeight || 720;
        const ox = Math.max(88, Math.min(w * 0.48, e.clientX));
        const oy = Math.max(76, Math.min(h - 68, e.clientY));
        touchJoy.active = true;
        touchJoy.mode = 'pointer';
        touchJoy.id = e.pointerId;
        touchJoy.originX = ox;
        touchJoy.originY = oy;
        touchJoy.dx = 0;
        touchJoy.dy = 0;
        updateJoyFromPoint(e.clientX, e.clientY);
      });

      joyZone.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        if (!touchJoy.active || touchJoy.mode !== 'pointer' || e.pointerId !== touchJoy.id) return;
        if (!state || !state.running || state.paused || state.ended) {
          resetTouchJoy();
          return;
        }
        e.preventDefault();
        updateJoyFromPoint(e.clientX, e.clientY);
      });

      const endPointerJoy = (e) => {
        if (e && e.pointerType === 'touch') return;
        if (touchJoy.active && touchJoy.mode === 'pointer' && (!e || e.pointerId === touchJoy.id)) {
          resetTouchJoy();
        }
      };
      joyZone.addEventListener('pointerup', endPointerJoy);
      joyZone.addEventListener('pointercancel', endPointerJoy);
      joyZone.addEventListener('lostpointercapture', endPointerJoy);
    }

    // Window-level touchmove suppresses browser horizontal swipe-back/scroll during battle
    window.addEventListener('touchmove', (e) => {
      if (!state || !state.running || state.paused || state.ended) {
        if (touchJoy.active || touchFollow.active) resetTouchJoy();
        return;
      }
      e.preventDefault();
      const list = e.touches;
      if (touchJoy.active && (touchJoy.mode === 'touch' || touchJoy.mode === 'dpad-touch')) {
        for (let i = 0; i < list.length; i++) {
          if (list[i].identifier === touchJoy.id) {
            if (touchJoy.mode === 'dpad-touch') updateDpadFromPoint(list[i].clientX, list[i].clientY);
            else updateJoyFromPoint(list[i].clientX, list[i].clientY);
            break;
          }
        }
      }
      if (touchFollow.active && touchFollow.mode === 'touch') {
        for (let i = 0; i < list.length; i++) {
          if (list[i].identifier === touchFollow.id) {
            touchFollow.screenX = list[i].clientX;
            touchFollow.screenY = list[i].clientY;
            break;
          }
        }
      }
    }, { passive: false });

    function endTouchJoy(e) {
      const activeList = (e && e.touches) || [];
      if (touchJoy.active && (touchJoy.mode === 'touch' || touchJoy.mode === 'dpad-touch')) {
        let stillDown = false;
        for (let i = 0; i < activeList.length; i++) {
          if (activeList[i].identifier === touchJoy.id) { stillDown = true; break; }
        }
        if (!stillDown) {
          touchJoy.active = false;
          touchJoy.mode = null;
          touchJoy.id = null;
          touchJoy.dx = 0;
          touchJoy.dy = 0;
          updateDpadHighlight(0, 0);
          positionJoyIdle();
        }
      }
      if (touchFollow.active && touchFollow.mode === 'touch') {
        let stillDown = false;
        for (let i = 0; i < activeList.length; i++) {
          if (activeList[i].identifier === touchFollow.id) { stillDown = true; break; }
        }
        if (!stillDown) {
          touchFollow.active = false;
          touchFollow.mode = null;
          touchFollow.id = null;
        }
      }
    }
    window.addEventListener('touchend', endTouchJoy, { passive: true });
    window.addEventListener('touchcancel', endTouchJoy, { passive: true });

    // Hold-anywhere pointer follow + auto-switch hybrid/tablet devices into touch mode
    canvas.addEventListener('touchstart', (e) => {
      if (uiCallbacks.onTouchDetected) uiCallbacks.onTouchDetected();
      if (touchCtrlMode !== 'follow') return;
      if (!state || !state.running || state.paused || state.ended) return;
      e.preventDefault();
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      touchFollow.active = true;
      touchFollow.mode = 'touch';
      touchFollow.id = t.identifier;
      touchFollow.screenX = t.clientX;
      touchFollow.screenY = t.clientY;
    }, { passive: false });

    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || touchCtrlMode !== 'follow') return;
      if (!state || !state.running || state.paused || state.ended) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      touchFollow.active = true;
      touchFollow.mode = 'pointer';
      touchFollow.id = e.pointerId;
      touchFollow.screenX = e.clientX;
      touchFollow.screenY = e.clientY;
    });

    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !touchFollow.active || touchFollow.mode !== 'pointer' || e.pointerId !== touchFollow.id) return;
      touchFollow.screenX = e.clientX;
      touchFollow.screenY = e.clientY;
    });

    const endPointerFollow = (e) => {
      if (e && e.pointerType === 'touch') return;
      if (touchFollow.active && touchFollow.mode === 'pointer' && (!e || e.pointerId === touchFollow.id)) {
        touchFollow.active = false;
        touchFollow.mode = null;
        touchFollow.id = null;
      }
    };
    canvas.addEventListener('pointerup', endPointerFollow);
    canvas.addEventListener('pointercancel', endPointerFollow);
    canvas.addEventListener('lostpointercapture', endPointerFollow);

    window.addEventListener('blur', resetTouchJoy);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        resetTouchJoy();
        if (state && state.running && !state.ended) saveRunSnapshot();
      }
    });
  }

  function resize() {
    if (!canvas) return;
    applyResolution();
  }

  // ---- Render resolution control -------------------------------------------------
  // The canvas is the whole cost centre: every frame touches the full backing store
  // several times (map pattern, grid, hazards, HUD overlays). On a HiDPI desktop the
  // backing store can reach 13M+ pixels, which is ~10 fps even on a decent GPU. We cap
  // the pixel budget per quality tier and let "auto" shrink/grow dynamically.
  const QUALITY_PRESETS = {
    auto: { budget: 2.6e6, minScale: 0.62, adaptive: true },
    sharp: { budget: 9.0e6, minScale: 1, adaptive: false },
    fast: { budget: 1.35e6, minScale: 0.5, adaptive: false }
  };
  let qualityMode = 'auto';
  let renderScale = 1; // dynamic multiplier while mode === 'auto'
  let currentDpr = 1;
  let frameCostEma = 8;
  let fpsEma = 60;
  let adaptTimer = 0;
  let lastDownscaleAt = 0;
  let fpsCap = 0;
  let pendingDt = 0;
  let redrawRequested = false; // canvas 被 resize/改画质清空后，需要补画一帧
  const intervalSamples = [];

  function qualityPreset() {
    return QUALITY_PRESETS[qualityMode] || QUALITY_PRESETS.auto;
  }

  function targetDpr() {
    const preset = qualityPreset();
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const device = Math.min(window.devicePixelRatio || 1, 2);
    const fit = Math.sqrt(preset.budget / (w * h));
    const scale = preset.adaptive ? renderScale : 1;
    const dpr = Math.min(device, Math.max(fit, preset.minScale)) * scale;
    return Math.max(0.45, Math.min(dpr, 2.5));
  }

  function applyResolution() {
    if (!canvas) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = targetDpr();
    const pxW = Math.max(1, Math.floor(w * dpr));
    const pxH = Math.max(1, Math.floor(h * dpr));
    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
      // 改 backing store 会把画布清成空白。若此时正停在设置/暂停面板上（渲染被 modal 跳过），
      // 画面就会一直黑着，所以这里强制补一帧。
      redrawRequested = true;
    }
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    currentDpr = dpr;
    vignetteCache = null;
    if (!touchJoy.active) positionJoyIdle();
  }

  function setRenderQuality(mode) {
    qualityMode = QUALITY_PRESETS[mode] ? mode : 'auto';
    renderScale = 1;
    frameCostEma = 8;
    adaptTimer = 0;
    intervalSamples.length = 0;
    applyResolution();
    return qualityMode;
  }

  function getRenderQuality() {
    return qualityMode;
  }

  function setFpsCap(cap) {
    const n = Number(cap);
    fpsCap = [0, 30, 45, 60].indexOf(n) !== -1 ? n : 0;
    pendingDt = 0;
    lastTs = performance.now();
    intervalSamples.length = 0;
    return fpsCap;
  }

  function getFpsCap() {
    return fpsCap;
  }

  function getPerfStats() {
    return {
      fps: Math.round(fpsEma * 10) / 10,
      cost: Math.round(frameCostEma * 10) / 10,
      dpr: Math.round(currentDpr * 100) / 100,
      pixels: canvas ? canvas.width * canvas.height : 0,
      mode: qualityMode,
      cap: fpsCap
    };
  }

  function toggleMouseFollow() {
    mouseFollow = !mouseFollow;
    if (uiCallbacks.onMouseModeChange) uiCallbacks.onMouseModeChange(mouseFollow);
    return mouseFollow;
  }

  function startRun(mapId, leadId, opts) {
    const D = window.ARK.DATA;
    const map = D.MAPS[mapId];
    const lead = D.LEADS[leadId];
    if (!map || !lead) return;

    const options = opts || {};
    const meta = options.meta || {};
    // 开局分队（集成战略分队）与危机合约（局前自选词条，条数不限）
    const squadList = D.SQUADS || [];
    const squadDef = squadList.find((x) => x.id === options.squadId) || squadList[0] || null;
    const contractList = D.CONTRACTS || [];
    const pickedContracts = (options.contracts || [])
      .map((id) => contractList.find((c) => c.id === id))
      .filter(Boolean);
    // 词条乘区统一汇总：所有 eff 里的同类乘区直接连乘，加法项累加
    const MULT_KEYS = ['enemyHp', 'enemyAtk', 'enemySpd', 'spawnRate', 'eliteGap', 'bossCd', 'ourHp', 'ourDmg', 'dmgTaken', 'sp', 'supCd', 'heal', 'xp', 'pickup', 'lane', 'surgeCd', 'surgeMult'];
    const SUM_KEYS = ['capBonus', 'bossDelay', 'ingots', 'supSlots', 'relicSlots'];
    const eff = {};
    MULT_KEYS.forEach((k) => { eff[k] = 1; });
    SUM_KEYS.forEach((k) => { eff[k] = 0; });
    eff.noMedic = false;
    eff.noRevive = false;
    eff.eliteDoubleEarly = false;
    let contractWeight = 0;
    let contractOrundumSum = 0;
    pickedContracts.forEach((c) => {
      contractWeight += c.weight || 1;
      contractOrundumSum += c.orundum || 0;
      const e = c.eff || {};
      MULT_KEYS.forEach((k) => { if (typeof e[k] === 'number') eff[k] *= e[k]; });
      SUM_KEYS.forEach((k) => { if (typeof e[k] === 'number') eff[k] += e[k]; });
      if (e.noMedic) eff.noMedic = true;
      if (e.noRevive) eff.noRevive = true;
      if (e.eliteDoubleEarly) eff.eliteDoubleEarly = true;
    });
    // 威胁等级由词条权重之和推导（不再手选 N0~N3）
    const grades = D.CONTRACT_GRADES || [];
    let grade = grades[0] || { lv: 0, tag: 'CL0', name: '常规作战', color: '#9ab3c2' };
    grades.forEach((g) => { if (contractWeight >= (g.minWeight || 0)) grade = g; });
    const diffDef = {
      id: 'cl' + grade.lv,
      name: `${grade.tag} ${grade.name}`,
      shortTag: grade.tag,
      color: grade.color,
      gradeName: grade.name,
      hpMult: eff.enemyHp,
      atkMult: eff.enemyAtk,
      spdMult: eff.enemySpd,
      spawnMult: eff.spawnRate,
      bossCdMult: eff.bossCd,
      orundumMult: 1
    };
    const challengeMode = pickedContracts.length > 0;
    const contractOrundum = 1 + contractOrundumSum;
    const maxHp = Math.round((lead.hp + (meta.hp || 0) * 15) * ((squadDef && squadDef.hpMult) || 1) * eff.ourHp);
    const startIngots = Math.max(0, 12 + (meta.ingot || 0) * 8 + ((squadDef && squadDef.ingots) || 0) + eff.ingots);
    // 双 Boss 随机路线：开局即从地图 Boss 池里随机锁定本把关底（中途不回滚，Boss 警告/血条/结局都认这一位）
    const bossPool = (Array.isArray(map.bossIds) && map.bossIds.length) ? map.bossIds : [map.bossId];
    const runBossId = bossPool[Math.floor(Math.random() * bossPool.length)] || bossPool[0];

    state = {
      running: true,
      paused: false,
      ended: false,
      diffId: diffDef.id,
      diffDef,
      challengeMode,
      endless: false,
      endlessStartTime: 0,
      endlessBossTimer: 80,
      endlessBossCount: 0,
      metaDmgMult: 1 + (meta.atk || 0) * 0.08,
      metaSpdMult: 1 + (meta.spd || 0) * 0.06,
      // 支援位：基础 3 + 局外「编队扩容」（每级 +1，最高 6）+ 合约修正；局内藏品（如 SSR 虹彩棱镜 +3）还能再扩
      maxSupports: Math.max(1, 3 + (meta.squad || 0) + eff.supSlots),
      metaSpMult: 1 + (meta.sp || 0) * 0.1,
      metaXpMult: (1 + (meta.xp || 0) * 0.1) * ((squadDef && squadDef.xpMult) || 1) * eff.xp,
      metaPickupMult: (1 + (meta.pickup || 0) * 0.22) * ((squadDef && squadDef.pickup) || 1) * eff.pickup,
      freeRerolls: meta.reroll || 0,
      revivesLeft: eff.noRevive ? 0 : meta.revive || 0,
      hadEvolution: false,

      // 开局分队 & 危机合约的乘区
      squadId: squadDef ? squadDef.id : null,
      squadDef,
      contracts: pickedContracts.map((c) => c.id),
      contractDefs: pickedContracts,
      contractOrundum,
      contractWeight,
      contractGrade: grade,
      dmgMult: ((squadDef && squadDef.dmgMult) || 1) * eff.ourDmg,
      dmgTakenMult: ((squadDef && squadDef.dmgTaken) || 1) * eff.dmgTaken,
      spMult: ((squadDef && squadDef.spMult) || 1) * eff.sp,
      supCdMult: ((squadDef && squadDef.supCdMult) || 1) * eff.supCd,
      enemyHpMult: eff.enemyHp,
      enemyAtkMult: eff.enemyAtk,
      spawnMulContract: eff.spawnRate,
      enemyCapBonus: eff.capBonus,
      noMedic: eff.noMedic,
      eliteGapMult: eff.eliteGap,
      eliteDoubleEarly: eff.eliteDoubleEarly,
      healMult: eff.heal,
      laneMult: eff.lane,
      surgeCdMult: eff.surgeCd,
      surgeMult: eff.surgeMult,
      bossDelay: eff.bossDelay,
      // 战术位：基础 20 + 局外「战术位扩容」（每级 +2，最高 30）+ 合约修正
      relicSlots: (meta.slot || 0) * 2 + eff.relicSlots,
      relicMods: null,
      baseMaxHp: maxHp,
      bondHealTimer: 0,
      bondLungmenTimer: 0,
      bondBulwarkTimer: 0,

      // 四路进攻：主攻方向每 30s 轮换一次
      lanes: [0, 0, 0, 0],
      mainLane: Math.floor(Math.random() * 4),
      laneTimer: 30,

      mapId,
      map,
      runBossId,
      leadId,
      leadDef: lead,
      time: 0,
      kills: 0,
      ingots: startIngots,
      robbedKannott: false,
      level: 1,
      xp: 0,
      xpNeed: 90,

      timelineDone: { enc1: false, shop1: false, midBoss: false, enc2: false, shop2: false, enc3: false, bossWarn: false, boss: false },
      usedEncounters: {},
      playerMoving: false,
      lightningTimer: 4.0,
      regenTimer: 0,
      vampireCounter: 0,
      mon3tr: null,
      lastLevelChoices: [],

      player: {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 19,
        hp: maxHp,
        maxHp,
        shield: (squadDef && squadDef.shield) || 0,
        nervous: 0,
        stunTimer: 0,
        invuln: 0,
        flash: 0,
        sp: Math.round(lead.spMax * 0.4),
        spMax: lead.spMax,
        skillTimer: 0,
        skillTick: 0,
        atkTimer: 0,
        facing: 0,
        inHazardSlow: false,
        inHaloBoost: false,
        inYanMatch: false,
        ringTimer: 0,
        ptilopsisCd: 0,
        dashTimer: 0,
        dashCd: 0,
        dashMaxCd: 2.4,
        dashDx: 1,
        dashDy: 0,
        swiftBuffTimer: 0
      },

      cam: { x: 0, y: 0 },
      shake: 0,
      screenFlash: 0,

      supports: {}, // id -> { level, timer, x, y, evolved }
      relics: [],
      relicSet: new Set(), // O(1) mirror of relics, queried many times per frame
      relicOverflow: [], // 藏品栏已满时排队等待"替换 / 分解"决策的藏品 id
      enemyView: [], // reusable "enemies + boss" scratch list, rebuilt once per frame

      enemies: [],
      pendingSplits: [], // 被击倒后延迟分裂出来的敌人（磨砻→木制瑞印、俗心→小说卷轴）
      boss: null,
      playerProjs: [],
      enemyProjs: [],
      zones: [],
      pickups: [],
      props: [], // destructible supply crates
      worldPOIs: [], // fixed distant landmarks
      particles: [],
      dmgNums: [],
      slashArcs: [],
      beams: [],
      afterimages: [],
      turrets: [],
      fallingSwords: [],
      ambients: [],

      // Map hazard state
      hazards: [],
      hazardSpawnTimer: 0.5,
      propSpawnTimer: 2.0,
      yanMode: 'bright',
      yanTimer: 15,
      yanPulseTimer: 0,

      autoSaveTimer: 10,
      spawnTimer: 0.5,
    surgeTimer: 95,
      eliteTimer: 26,
      hudTimer: 0,
      hitstop: 0,
      dmgBySource: {},
      waveEventTimer: 115,
      waveEventIdx: 0
    };

    // 开局羁绊：主控若为【独行】且队中暂无第二名独行干员，立即结算生命上限 +60% 与初始 SP +15
    state._bondSig = null;
    state._bondInfo = null;
    syncBondHp();
    if (bondTier('solo') > 0 && bondMemberIds(leadId).indexOf('solo') !== -1) {
      state.player.sp = Math.min(state.player.spMax, state.player.sp + 15);
    }

    seedInitialHazards();
    seedWorldPOIs();
    seedInitialProps();
    seedAmbients();
    viewStamp = -1;
    window.ARK.Audio.startBgm('battle');
    if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
    lastTs = performance.now();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function continueEndless() {
    if (!state) return;
    state.endless = true;
    state.endlessStartTime = state.time;
    state.ended = false;
    state.paused = false;
    state.boss = null;
    state.endlessBossTimer = 75;
    healPlayer(Math.round(state.player.maxHp * 0.45));
    addToast('已进入无尽模式！小怪血量不再成长，敌方伤害随波次持续攀升；每 75 秒降临更强头目。', '#facc15');
    lastTs = performance.now();
    if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
  }

  // 无尽模式的敌方伤害成长：进入无尽后不再增加小怪血量，只按「已击破无尽头目数 + 无尽时长」持续抬高伤害，避免后期玩家无敌
  function endlessDamageScale(perBoss, perMinute, base) {
    if (!state || !state.endless) return 1;
    const t0 = state.endlessStartTime != null ? state.endlessStartTime : Math.min(state.time, 480);
    const elapsed = Math.max(0, state.time - t0);
    return base + (state.endlessBossCount || 0) * perBoss + (elapsed / 60) * perMinute;
  }

  // 主动结算无尽行动：走正常结算界面，战绩（时长/击破/无尽头目数/合成玉）全部入账
  function settleEndless() {
    if (!state || !state.endless || state.ended) return false;
    const bosses = state.endlessBossCount || 0;
    const mins = Math.floor(state.time / 60);
    const secs = Math.floor(state.time % 60);
    const tStr = `${mins}分${secs < 10 ? '0' : ''}${secs}秒`;
    endRun(true, 'ENDLESS SETTLEMENT', '无尽行动 · 主动结算', `你主动结束了本次无尽行动：共存活 ${tStr}，击破 ${bosses} 只无尽头目。本次战绩已折算为合成玉并入档。`, null, { settled: true });
    return true;
  }

  function stopRun() {
    resetTouchJoy();
    window.ARK.Audio.stopBgm();
    if (state) state.running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function setPaused(p) {
    if (!state) return;
    state.paused = p;
    if (p) {
      resetTouchJoy();
      saveRunSnapshot();
    } else {
      lastTs = performance.now();
    }
  }

  function seedAmbients() {
    state.ambients = [];
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    const count = 42;
    for (let i = 0; i < count; i++) {
      state.ambients.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.5 + Math.random() * 2.5,
        vx: (Math.random() - 0.5) * 28,
        vy: 18 + Math.random() * 34,
        alpha: 0.25 + Math.random() * 0.45
      });
    }
  }

  function seedInitialHazards() {
    const px = state.player.x;
    const py = state.player.y;
    const type = state.map.hazardType;
    const TAU = Math.PI * 2;
    // 开局播种：角度按等分环带铺开（带抖动），寿命逐个错开，
    // 避免一开始就挤出四五块叠在同一个方向、又同时一起消失。
    const ringAngle = (i, n) => (i / n) * TAU + (Math.random() - 0.5) * (TAU / n) * 0.55;

    if (type === 'frost') {
      const n = 6;
      for (let i = 0; i < n; i++) {
        spawnFrostCrystal(px, py, 300 + Math.random() * 380, ringAngle(i, n), i * 2.6);
      }
    } else if (type === 'nethersea') {
      const n = 6;
      for (let i = 0; i < n; i++) {
        spawnNetherseaPatch(px, py, 260 + Math.random() * 360, ringAngle(i, n), i * 3.4);
      }
    } else if (type === 'halo') {
      const n = 4;
      for (let i = 0; i < n; i++) {
        spawnHaloZone(px, py, 200 + Math.random() * 300, ringAngle(i, n), i * 3.2);
      }
    } else if (type === 'ink_duality') {
      const n = 6;
      for (let i = 0; i < n; i++) {
        spawnInkZone(px, py, 200 + Math.random() * 300, i % 2 === 0 ? 'bright' : 'dark', ringAngle(i, n), i * 2.8);
      }
    }
  }

  function clampToWorld(x, y, margin) {
    const m = margin || 0;
    const map = state ? state.map : null;
    if (!map || map.topology === 'infinite') return { x, y };
    if (map.topology === 'horizontal') {
      const half = (map.corridorHalf || 440) - m;
      return { x, y: clamp(y, -half, half) };
    }
    if (map.topology === 'vertical') {
      const half = (map.corridorHalf || 520) - m;
      return { x: clamp(x, -half, half), y };
    }
    return { x, y };
  }

  function seedWorldPOIs() {
    state.worldPOIs = [];
    const map = state.map;
    // Two opposite supply airdrops
    let p1 = { x: 1280, y: 0 };
    let p2 = { x: -1280, y: 0 };
    if (map.topology === 'vertical') {
      p1 = { x: 0, y: -1280 };
      p2 = { x: 0, y: 1280 };
    } else if (map.topology === 'infinite') {
      const a1 = Math.random() * Math.PI * 2;
      p1 = { x: Math.cos(a1) * 1280, y: Math.sin(a1) * 1280 };
      p2 = { x: -p1.x, y: -p1.y };
    }
    state.worldPOIs.push({ id: 'drop_1', type: 'relic_drop', label: '空投藏品', color: '#38bdf8', icon: '箱', x: p1.x, y: p1.y, collected: false });
    state.worldPOIs.push({ id: 'drop_2', type: 'relic_drop', label: '空投藏品', color: '#38bdf8', icon: '箱', x: p2.x, y: p2.y, collected: false });

    if (state.mapId === 'chernobog') {
      const a3 = Math.random() * Math.PI * 2;
      state.worldPOIs.push({
        id: 'patriot_poi',
        type: 'patriot_emblem',
        label: '破碎盾徽',
        color: '#f59e0b',
        icon: '徽',
        x: Math.cos(a3) * 1750,
        y: Math.sin(a3) * 1750,
        collected: false
      });
    }
  }

  function seedInitialProps() {
    state.props = [];
    for (let i = 0; i < 6; i++) {
      spawnSupplyCrate(state.player.x, state.player.y, 200 + Math.random() * 440);
    }
  }

  function spawnSupplyCrate(cx, cy, distAmt) {
    const a = Math.random() * Math.PI * 2;
    const pos = clampToWorld(cx + Math.cos(a) * distAmt, cy + Math.sin(a) * distAmt, 70);
    state.props.push({
      x: pos.x,
      y: pos.y,
      hp: 24,
      maxHp: 24,
      radius: 16,
      flash: 0
    });
  }

  // 特殊地形投放点：不再纯随机取角，而是在一圈候选点里挑「与已有地形圈间隙最大」的那个，
  // 让圈与圈彼此错开铺在周围，而不是几块叠在同一处。
  const HAZARD_TAU = Math.PI * 2;
  function pickHazardSpot(cx, cy, minR, maxR, radius) {
    // 黄金角步进：每次投放的候选扇区都会旋转，不会总落在同一个方向
    const phase = (state.time * 2.39996) % HAZARD_TAU;
    let best = null;
    // 两轮候选：先按正常环带找，挤不下就把环带往外推一圈再找
    for (let pass = 0; pass < 2; pass++) {
      const lo = pass === 0 ? minR : minR * 1.3;
      const hi = pass === 0 ? maxR : maxR * 1.7;
      const span = Math.max(1, hi - lo);
      for (let i = 0; i < 10; i++) {
        const a = phase + pass * 0.7 + (i / 10) * HAZARD_TAU + (Math.random() - 0.5) * 0.5;
        const d = lo + Math.random() * span;
        const pos = clampToWorld(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 130);
        let gap = Infinity;
        for (let k = 0; k < state.hazards.length; k++) {
          const o = state.hazards[k];
          const g = dist(pos.x, pos.y, o.x, o.y) - (o.r + radius) * 0.95;
          if (g < gap) gap = g;
        }
        if (gap === Infinity) return { x: pos.x, y: pos.y, gap: gap };
        if (!best || gap > best.gap) best = { x: pos.x, y: pos.y, gap: gap };
        if (gap > 48) return { x: pos.x, y: pos.y, gap: gap };
      }
      if (best && best.gap > 8) return best;
    }
    // 挤不开就不放：宁可这一波少一块地形，也不要两块叠成一坨
    return best && best.gap >= 0 ? best : null;
  }

  function spawnFrostCrystal(cx, cy, band, angle, lifeBonus) {
    const r = 95 + Math.random() * 30;
    const pos = angle != null
      ? clampToWorld(cx + Math.cos(angle) * band, cy + Math.sin(angle) * band, 130)
      : pickHazardSpot(cx, cy, band, band * 1.32, r);
    if (!pos) return;
    const life = 55 + Math.random() * 20 + (lifeBonus || 0);
    state.hazards.push({
      type: 'frost',
      x: pos.x,
      y: pos.y,
      r: r,
      life: life,
      maxLife: Math.max(75, life),
      age: 0,
      alpha: 0,
      pulse: Math.random() * Math.PI * 2
    });
  }

  function spawnNetherseaPatch(cx, cy, band, angle, lifeBonus) {
    const r = 72 + Math.random() * 38;
    const pos = angle != null
      ? clampToWorld(cx + Math.cos(angle) * band, cy + Math.sin(angle) * band, 120)
      : pickHazardSpot(cx, cy, band, band * 1.32, r);
    if (!pos) return;
    const life = 65 + Math.random() * 20 + (lifeBonus || 0);
    state.hazards.push({
      type: 'nethersea',
      x: pos.x,
      y: pos.y,
      r: r,
      life: life,
      maxLife: Math.max(85, life),
      age: 0,
      alpha: 0,
      pulse: Math.random() * Math.PI * 2
    });
  }

  function spawnHaloZone(cx, cy, band, angle, lifeBonus) {
    const r = 105;
    const pos = angle != null
      ? clampToWorld(cx + Math.cos(angle) * band, cy + Math.sin(angle) * band, 130)
      : pickHazardSpot(cx, cy, band, band * 1.32, r);
    if (!pos) return;
    const life = 50 + Math.random() * 15 + (lifeBonus || 0);
    state.hazards.push({
      type: 'halo',
      x: pos.x,
      y: pos.y,
      r: r,
      life: life,
      maxLife: Math.max(65, life),
      age: 0,
      alpha: 0,
      pulse: Math.random() * Math.PI * 2
    });
  }

  function spawnInkZone(cx, cy, band, mode, angle, lifeBonus) {
    const r = 112;
    const pos = angle != null
      ? clampToWorld(cx + Math.cos(angle) * band, cy + Math.sin(angle) * band, 130)
      : pickHazardSpot(cx, cy, band, band * 1.32, r);
    if (!pos) return;
    const life = 60 + Math.random() * 20 + (lifeBonus || 0);
    state.hazards.push({
      type: 'ink',
      mode: mode || (Math.random() < 0.5 ? 'bright' : 'dark'),
      x: pos.x,
      y: pos.y,
      r: r,
      life: life,
      maxLife: Math.max(80, life),
      age: 0,
      alpha: 0,
      pulse: Math.random() * Math.PI * 2
    });
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function hasRelic(id) {
    if (!state) return false;
    if (state.relicSet) return state.relicSet.has(id);
    return state.relics.indexOf(id) !== -1;
  }

  // ——— 藏品通用加成（mods）———
  // 新一批"常备物资"不再逐件写死 if，而是用一张表描述：乘区键相乘、加区键相加。
  // 聚合结果缓存在 state.relicMods，拿到新藏品时置空重算（藏品 ≤30 件，代价可以忽略）。
  const RELIC_NEUTRAL_MODS = {
    dmg: 1, atkSpd: 1, spRegen: 1, moveSpd: 1, heal: 1, xp: 1, pickup: 1, dmgTaken: 1,
    arts: 1, phys: 1, trueDmg: 1, skill: 1, supCd: 1, dashCd: 1, shopOff: 1, ingotMult: 1, supDmg: 1,
    critC: 0, critD: 0, hpMax: 0, dmgFlat: 0, ingotBonus: 0,
    spInit: 0, supSlot: 0, chestBonus: 0, spOnHit: 0, atkSpdPerIngot: 0
  };
  const RELIC_ADD_KEYS = [
    'critC', 'critD', 'hpMax', 'dmgFlat', 'ingotBonus',
    'spInit', 'supSlot', 'chestBonus', 'spOnHit', 'atkSpdPerIngot'
  ];

  function computeRelicMods() {
    const mods = Object.assign({}, RELIC_NEUTRAL_MODS);
    if (!state || !state.relics) return mods;
    const D = window.ARK.DATA;
    const list = state.relics;
    for (let i = 0; i < list.length; i++) {
      const def = D.RELICS[list[i]];
      const md = def && def.mods;
      if (!md) continue;
      const keys = Object.keys(md);
      for (let k = 0; k < keys.length; k++) {
        const key = keys[k];
        if (!(key in mods)) continue;
        if (RELIC_ADD_KEYS.indexOf(key) !== -1) mods[key] += md[key];
        else mods[key] *= md[key];
      }
    }
    return mods;
  }

  function relicMods() {
    if (!state) return RELIC_NEUTRAL_MODS;
    if (!state.relicMods) state.relicMods = computeRelicMods();
    return state.relicMods;
  }

  // ——— 阵容羁绊（参考卫戍协议「盟约」）———
  // 核心盟约按干员所属势力/阵营计数，附加盟约按战斗职能计数；「绝技」自动统计精二/觉醒支援位。
  // 入队、升阶、觉醒后调用 invalidateBonds() 重算；每个盟约只取当前最高档位的 mods（不与低档叠加）。
  const BOND_NEUTRAL_MODS = {
    spMult: 1, supCdMult: 1, skillDmg: 1, artsDmg: 1, physDmg: 1, healMult: 1, dmgTaken: 1,
    moveSpd: 1, atkSpd: 1, dashCd: 1, supDmg: 1, eliteSupDmg: 1, preciseDmg: 1, eliteTargetDmg: 1, soloDmg: 1,
    critC: 0, critD: 0, preciseCritC: 0, preciseCritD: 0,
    resShredStep: 0, resShredCap: 0,
    lungmenShieldAmt: 0, lungmenShieldCd: 8, bulwarkShieldAmt: 0, bulwarkShieldCd: 6,
    healTickInt: 0, healTickPct: 0, swiftDur: 0, swiftDmg: 0
  };
  const BOND_MULT_KEYS = [
    'spMult', 'supCdMult', 'skillDmg', 'artsDmg', 'physDmg', 'healMult', 'dmgTaken',
    'moveSpd', 'atkSpd', 'dashCd', 'supDmg', 'eliteSupDmg', 'preciseDmg', 'eliteTargetDmg', 'soloDmg'
  ];
  const BOND_ADD_KEYS = ['critC', 'critD', 'preciseCritC', 'preciseCritD'];

  function bondMemberIds(opId) {
    const D = window.ARK.DATA;
    return (D.BOND_MEMBERS && D.BOND_MEMBERS[opId]) || [];
  }

  function bondTierFor(def, count) {
    if (!def) return 0;
    if (def.rule === 'solo') return count === 1 ? 1 : 0;
    let tier = 0;
    const tiers = def.tiers || [];
    for (let i = 0; i < tiers.length; i++) {
      if (count >= tiers[i].need) tier++;
    }
    return tier;
  }

  function invalidateBonds() {
    if (!state) return;
    state._bondSig = null;
    state._bondInfo = null;
  }

  function getBondInfo() {
    if (!state) return null;
    const D = window.ARK.DATA;
    const defs = D.BONDS || {};
    const supIds = Object.keys(state.supports);
    let sig = state.leadId;
    for (let i = 0; i < supIds.length; i++) {
      const s = state.supports[supIds[i]];
      sig += '|' + supIds[i] + ':' + (s.level || 1) + (s.evolved ? 'E' : '');
    }
    if (state._bondSig === sig && state._bondInfo) return state._bondInfo;

    const counts = {};
    const bondIds = Object.keys(defs);
    for (let i = 0; i < bondIds.length; i++) counts[bondIds[i]] = 0;
    bondMemberIds(state.leadId).forEach((bid) => {
      if (counts[bid] != null) counts[bid]++;
    });
    for (let i = 0; i < supIds.length; i++) {
      const sid = supIds[i];
      bondMemberIds(sid).forEach((bid) => {
        if (counts[bid] != null) counts[bid]++;
      });
      const s = state.supports[sid];
      if (defs.elite && s && (s.level >= 5 || s.evolved)) counts.elite++;
    }

    const entries = [];
    const tiersById = {};
    for (let i = 0; i < bondIds.length; i++) {
      const id = bondIds[i];
      const def = defs[id];
      const count = counts[id] || 0;
      const tier = bondTierFor(def, count);
      tiersById[id] = tier;
      const tiers = def.tiers || [];
      let nextNeed = null;
      if (def.rule === 'solo') nextNeed = count === 0 ? 1 : null;
      else if (tier < tiers.length) nextNeed = tiers[tier].need;
      entries.push({
        id, name: def.name, kind: def.kind, icon: def.icon, color: def.color, desc: def.desc || '',
        rule: def.rule || null, auto: def.auto || null,
        count, tier, maxTier: tiers.length, nextNeed,
        tiers: tiers.map((t) => ({ need: t.need, text: t.text }))
      });
    }

    const mods = Object.assign({}, BOND_NEUTRAL_MODS);
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (e.tier <= 0) continue;
      const md = ((defs[e.id].tiers || [])[e.tier - 1] || {}).mods || {};
      const keys = Object.keys(md);
      for (let k = 0; k < keys.length; k++) {
        const key = keys[k];
        const val = md[key];
        if (!(key in mods)) continue;
        if (BOND_MULT_KEYS.indexOf(key) !== -1) mods[key] *= 1 + val;
        else if (BOND_ADD_KEYS.indexOf(key) !== -1) mods[key] += val;
        else mods[key] = val;
      }
    }
    mods.supCdMult = Math.max(0.35, mods.supCdMult);
    mods.dashCd = Math.max(0.3, mods.dashCd);
    mods.dmgTaken = Math.max(0.25, mods.dmgTaken);

    const info = { sig, counts, tiers: tiersById, entries, mods };
    state._bondSig = sig;
    state._bondInfo = info;
    return info;
  }

  function bondMods() {
    const info = getBondInfo();
    return info ? info.mods : BOND_NEUTRAL_MODS;
  }

  function bondTier(id) {
    const info = getBondInfo();
    return info && info.tiers[id] ? info.tiers[id] : 0;
  }

  function sourceHasBond(srcKey, bondId) {
    if (!state) return false;
    const opId = srcKey === 'lead' ? state.leadId : srcKey;
    return bondMemberIds(opId).indexOf(bondId) !== -1;
  }

  // 独行：仅当全队恰好 1 名【独行】干员时生效
  function activeSoloMember() {
    if (!state) return null;
    const info = getBondInfo();
    if (!info || info.tiers.solo <= 0) return null;
    if (bondMemberIds(state.leadId).indexOf('solo') !== -1) return 'lead';
    const ids = Object.keys(state.supports);
    for (let i = 0; i < ids.length; i++) {
      if (bondMemberIds(ids[i]).indexOf('solo') !== -1) return ids[i];
    }
    return null;
  }

  // 主控【独行】最大生命 +60%（动态同步：后续再编入第二名独行干员时立即恢复基础上限）
  function syncBondHp() {
    if (!state || !state.player) return;
    const p = state.player;
    if (!state.baseMaxHp) state.baseMaxHp = p.maxHp;
    const soloLead = bondTier('solo') > 0 && bondMemberIds(state.leadId).indexOf('solo') !== -1;
    const target = Math.round(state.baseMaxHp * (soloLead ? 1.6 : 1));
    if (target !== p.maxHp) {
      const delta = target - p.maxHp;
      p.maxHp = target;
      if (delta > 0) p.hp = Math.min(target, p.hp + delta);
      else p.hp = Math.min(target, p.hp);
    }
  }

  function currentBondTiers() {
    const info = getBondInfo();
    if (!info) return {};
    return Object.assign({}, info.tiers);
  }

  function romanTier(tier) {
    return tier === 1 ? 'Ⅰ' : tier === 2 ? 'Ⅱ' : tier >= 3 ? 'Ⅲ' : '';
  }

  function announceBondChanges(beforeTiers) {
    const info = getBondInfo();
    if (!info) return;
    info.entries.forEach((e) => {
      const before = beforeTiers && beforeTiers[e.id] != null ? beforeTiers[e.id] : 0;
      if (e.tier > before) {
        const txt = (e.tiers[e.tier - 1] && e.tiers[e.tier - 1].text) || '';
        addToast(`羁绊${before === 0 ? '激活' : '升级'}【${e.name}】${e.maxTier > 1 ? romanTier(e.tier) : ''}：${txt}`, e.color || '#facc15');
      } else if (before > 0 && e.tier < before) {
        addToast(`羁绊失效【${e.name}】${e.rule === 'solo' ? '（编入了多名独行干员）' : '（人数不再满足）'}`, '#94a3b8');
      }
    });
  }

  // 升级草稿卡预览：这次选择会让哪些羁绊激活/升级
  function previewBondChanges(supportId) {
    if (!state) return [];
    const D = window.ARK.DATA;
    const sup = D.SUPPORTS[supportId];
    if (!sup || !D.BONDS) return [];
    const info = getBondInfo();
    const cur = state.supports[supportId];
    const out = [];
    const test = (bid, countAfter) => {
      const def = D.BONDS[bid];
      if (!def) return;
      const before = info.tiers[bid] || 0;
      const after = bondTierFor(def, countAfter);
      if (after > before) {
        const tierDef = (def.tiers || [])[after - 1];
        out.push({
          id: bid, name: def.name, color: def.color, icon: def.icon,
          countBefore: info.counts[bid] || 0, countAfter,
          tierBefore: before, tierAfter: after,
          text: tierDef ? tierDef.text : ''
        });
      } else if (before > 0 && after < before) {
        out.push({
          id: bid, name: def.name, color: '#94a3b8', icon: def.icon,
          countBefore: info.counts[bid] || 0, countAfter,
          tierBefore: before, tierAfter: after,
          lost: true,
          text: def.rule === 'solo' ? '编入 2 名及以上【独行】干员时失效' : ''
        });
      }
    };
    if (!cur) {
      bondMemberIds(supportId).forEach((bid) => test(bid, (info.counts[bid] || 0) + 1));
    } else if (cur.level < 5 && D.BONDS.elite && cur.level + 1 >= 5) {
      test('elite', (info.counts.elite || 0) + 1);
    }
    return out;
  }

  function addBondShield(amt, color) {
    const p = state.player;
    const cap = Math.round(p.maxHp * 0.5);
    if (p.shield >= cap) return;
    const add = Math.min(amt, cap - p.shield);
    p.shield += add;
    spawnDmgNum(p.x, p.y - 26, `+${Math.round(add)} 护盾`, color || '#38bdf8', false);
  }

  function updateBondPassives(dt) {
    const p = state.player;
    const bm = bondMods();
    if (p.swiftBuffTimer > 0) p.swiftBuffTimer = Math.max(0, p.swiftBuffTimer - dt);
    if (bm.healTickInt > 0 && bm.healTickPct > 0) {
      state.bondHealTimer = (state.bondHealTimer || 0) + dt;
      if (state.bondHealTimer >= bm.healTickInt) {
        state.bondHealTimer -= bm.healTickInt;
        healPlayer(Math.max(1, p.maxHp * bm.healTickPct));
      }
    } else {
      state.bondHealTimer = 0;
    }
    if (bm.lungmenShieldAmt > 0) {
      state.bondLungmenTimer = (state.bondLungmenTimer || 0) + dt;
      if (state.bondLungmenTimer >= bm.lungmenShieldCd) {
        state.bondLungmenTimer = 0;
        addBondShield(bm.lungmenShieldAmt, '#f87171');
      }
    } else {
      state.bondLungmenTimer = 0;
    }
    if (bm.bulwarkShieldAmt > 0) {
      state.bondBulwarkTimer = (state.bondBulwarkTimer || 0) + dt;
      if (state.bondBulwarkTimer >= bm.bulwarkShieldCd) {
        state.bondBulwarkTimer = 0;
        addBondShield(bm.bulwarkShieldAmt, '#22c55e');
      }
    } else {
      state.bondBulwarkTimer = 0;
    }
  }

  // Enemies plus the current boss as a per-frame snapshot, without allocating a new array
  // on every bullet / support tick. Rebuilt once per update tick, so nested calls that
  // happen inside the same tick all read the same stable list.
  let viewStamp = -1;
  function enemyList() {
    const stamp = state.frameStamp || 0;
    if (viewStamp === stamp) return state.enemyView;
    viewStamp = stamp;
    const view = state.enemyView;
    view.length = 0;
    const list = state.enemies;
    for (let i = 0; i < list.length; i++) view.push(list[i]);
    if (state.boss && state.boss.hp > 0) view.push(state.boss);
    return view;
  }


  // 分解一件藏品能换到多少源石锭（藏品栏已满时玩家可选"分解新藏品"）
  function relicDismantleValue(def) {
    const rar = (def && def.rarity) || 'R';
    if (rar === 'SSR') return 60;
    if (rar === 'SR') return 40;
    if (rar === 'R') return 26;
    if (rar === 'KEY') return 25;
    return 16;
  }

  // 真正入栏：记录藏品并结算"获得时立即生效"的副作用（加生命上限、技法、支援位扩容…）
  function acquireRelic(id) {
    const D = window.ARK.DATA;
    const def = D.RELICS[id];
    state.relics.push(id);
    if (!state.relicSet) state.relicSet = new Set(state.relics);
    else state.relicSet.add(id);
    state.relicMods = null;
    const p = state.player;
    if (id === 'kettle') {
      p.maxHp += 40;
      healPlayer(Math.round(p.maxHp * 0.5));
    } else if (id === 'rhodes_armor') {
      p.maxHp += 30;
      healPlayer(30);
    } else if (id === 'glass_cannon') {
      p.maxHp = Math.max(40, Math.round(p.maxHp * 0.8));
      p.hp = Math.min(p.hp, p.maxHp);
    } else if (id === 'patriot_emblem') {
      p.maxHp += 25;
      healPlayer(25);
      addToast('获得信物【破碎的盾徽】· 生命上限 +25！', '#f59e0b');
    } else {
      const md = def.mods;
      if (md && md.hpMax) {
        p.maxHp += md.hpMax;
        healPlayer(md.hpMax);
      }
      if (md && md.spInit) {
        p.sp = Math.min(p.spMax, p.sp + md.spInit);
        spawnDmgNum(p.x, p.y - 26, `+${md.spInit}技力`, '#9ab3c2', false);
      }
      if (md && md.supSlot) {
        state.maxSupports = Math.max(1, (state.maxSupports || 3) + md.supSlot);
        addToast(`编制扩充 · 支援位上限 ${state.maxSupports}`, '#e8eaed');
      }
      addToast(`获得藏品【${def.name}】${def.rarity === 'SSR' ? ' · SSR 炫彩藏品！' : ''}`, def.color);
    }
  }

  // 移出一件藏品（仅"替换"流程调用）：尽量把获得时改过的面板数值还原回去
  function removeRelicForSwap(id) {
    const D = window.ARK.DATA;
    const def = D.RELICS[id];
    if (!def) return false;
    if (def.rarity === 'KEY' || id === 'patriot_emblem') return false; // 信物不可替换
    const idx = state.relics.indexOf(id);
    if (idx === -1) return false;
    const md = def.mods || {};
    const p = state.player;
    if (id === 'kettle') p.maxHp = Math.max(40, p.maxHp - 40);
    else if (id === 'rhodes_armor') p.maxHp = Math.max(40, p.maxHp - 30);
    else if (id === 'glass_cannon') p.maxHp = Math.round(p.maxHp / 0.8);
    if (md.hpMax) p.maxHp = Math.max(40, p.maxHp - md.hpMax);
    if (md.supSlot) state.maxSupports = Math.max(1, (state.maxSupports || 3) - md.supSlot);
    p.hp = Math.min(p.hp, p.maxHp);
    state.relics.splice(idx, 1);
    if (state.relicSet) state.relicSet.delete(id);
    state.relicMods = null;
    return true;
  }

  function addRelic(id) {
    const D = window.ARK.DATA;
    if (!state || !D.RELICS[id]) return;
    if (hasRelic(id)) {
      state.ingots += 15;
      addToast(`已拥有【${D.RELICS[id].name}】，转为 +15 源石锭`, '#facc15');
      return;
    }
    // 藏品栏已满：不再自动转成资源，而是进队列，由玩家在弹窗里选「替换哪一件」或「分解新藏品」
    if (state.relics.length >= relicCap()) {
      if (!state.relicOverflow) state.relicOverflow = [];
      state.relicOverflow.push(id);
      const isFirst = state.relicOverflow.length === 1;
      if (isFirst && uiCallbacks.onRelicOverflow) uiCallbacks.onRelicOverflow(id);
      if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
      return;
    }
    acquireRelic(id);
    if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
  }

  // 给 UI 的"藏品栏已满"弹窗数据
  function getRelicOverflowState() {
    const D = window.ARK.DATA;
    if (!state || !state.relicOverflow || !state.relicOverflow.length) return null;
    const id = state.relicOverflow[0];
    const def = D.RELICS[id];
    if (!def) return null;
    return {
      id,
      name: def.name,
      desc: def.desc,
      rarity: def.rarity || 'R',
      color: def.color || '#facc15',
      icon: def.icon,
      disIngots: relicDismantleValue(def),
      cap: relicCap(),
      owned: state.relics.slice(),
      queue: state.relicOverflow.slice()
    };
  }

  // 处理队首的溢出藏品：action = 'replace'（replaceId=被换下的旧藏品）| 'dismantle'（分解换资源）
  function resolveRelicOverflow(decision) {
    const D = window.ARK.DATA;
    if (!state || !state.relicOverflow || !state.relicOverflow.length) return null;
    const id = state.relicOverflow[0];
    const def = D.RELICS[id];
    const act = decision && decision.action;
    if (act === 'replace') {
      const oldId = decision.replaceId;
      if (!oldId || oldId === id || !hasRelic(oldId)) return null;
      removeRelicForSwap(oldId); // KEY 信物会被拒绝（返回 false 且不改动 relics）
      if (hasRelic(oldId)) return null;
      state.relicOverflow.shift();
      acquireRelic(id);
      addToast(`以【${def.name}】替换了【${D.RELICS[oldId].name}】`, def.color);
    } else if (act === 'dismantle') {
      const ing = relicDismantleValue(def);
      state.relicOverflow.shift();
      state.ingots += ing;
      healPlayer(Math.round(state.player.maxHp * 0.12));
      addToast(`分解【${def.name}】→ +${ing} 源石锭 · 回复 12% 生命`, '#f59e0b');
    } else {
      return null;
    }
    const next = state.relicOverflow[0] || null;
    if (next && uiCallbacks.onRelicOverflow) uiCallbacks.onRelicOverflow(next);
    if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
    if (!next) resumeAfterModal();
    return { next };
  }

  function healPlayer(amt) {
    if (!state || amt <= 0) return;
    const p = state.player;
    const mult = (hasRelic('white_flower') ? 1.4 : 1) * relicMods().heal * bondMods().healMult * (state.healMult || 1);
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + amt * mult);
    const real = Math.round(p.hp - before);
    if (real > 0) {
      spawnDmgNum(p.x, p.y - 26, `+${real}`, '#4ade80', false);
    }
  }

  function addToast(text, color) {
    if (uiCallbacks.onToast) uiCallbacks.onToast(text, color);
  }

  function getMoveSpeedMult() {
    let mult = state.metaSpdMult * relicMods().moveSpd * bondMods().moveSpd;
    if (state.player.inHazardSlow) mult *= 0.6;
    if (hasRelic('abyssal_compass')) mult *= 1.18;
    const ang = state.supports.angelina;
    if (ang) mult *= 1 + (0.03 + ang.level * 0.03);
    return mult;
  }

  function getDashMaxCd() {
    return (hasRelic('abyssal_compass') ? 2.4 * 0.65 : 2.4) * relicMods().dashCd * bondMods().dashCd;
  }

  function getBlastMult() {
    return state.leadId === 'wisadel' ? 1.15 : 1.0;
  }

  function getAtkSpeedMult() {
    const rm = relicMods();
    let mult = rm.atkSpd * bondMods().atkSpd;
    const p = state.player;
    if (p.inHaloBoost) mult *= 1.45;
    if (hasRelic('golden_chalice')) {
      const bonus = Math.min(0.8, Math.floor(state.ingots / 10) * 0.08);
      mult *= 1 + bonus;
    }
    if (hasRelic('kings_spear') && p.hp / p.maxHp < 0.3) {
      mult *= 1.5;
    }
    if (hasRelic('chariot_wheel') && state.playerMoving) {
      mult *= 1.2;
    }
    if (hasRelic('black_tulip')) {
      mult *= 1.22;
    }
    // 「投币玩具 / 骑士戒律」系：源石锭越多攻速越高
    if (rm.atkSpdPerIngot > 0) {
      mult *= 1 + Math.min(0.6, Math.floor(state.ingots / 5) * rm.atkSpdPerIngot);
    }
    return mult;
  }

  function getDmgMult(isSkill) {
    const rm = relicMods();
    let mult = state.metaDmgMult * (state.dmgMult || 1) * rm.dmg;
    if (isSkill) mult *= rm.skill * bondMods().skillDmg;
    const p = state.player;
    if (hasRelic('civilight')) mult *= 1.3;
    if (hasRelic('kings_spear') && p.hp / p.maxHp < 0.3) mult *= 1.25;
    if (hasRelic('glass_cannon')) mult *= 1.45;
    if (isSkill && hasRelic('old_fan')) mult *= 1.6;
    if (isSkill && hasRelic('black_tulip')) mult *= 2.0;
    if (p.inYanMatch) mult *= 2.0;
    if (hasRelic('blood_sapphire')) {
      mult *= 1 + Math.min(0.45, Math.floor(state.kills / 15) * 0.03);
    }
    const sk = state.supports.skalter;
    if (sk) {
      const skBonus = [0.10, 0.16, 0.22, 0.28, 0.35][Math.min(4, sk.level - 1)];
      mult *= 1 + skBonus;
    }
    return mult;
  }

  function getSpRegenRate() {
    const p = state.player;
    let rate = state.leadDef.spRegen * relicMods().spRegen;
    if (state.leadId === 'silverash') rate *= 1.15;
    const pti = state.supports.ptilopsis;
    if (pti) {
      const ptiBonus = [1.18, 1.28, 1.38, 1.50, 1.65][Math.min(4, pti.level - 1)];
      rate *= ptiBonus;
    }
    if (hasRelic('shattered_crown')) rate *= 1.25;
    if (p.inHaloBoost) rate *= 1.6;
    if (state.metaSpMult) rate *= state.metaSpMult;
    if (state.spMult) rate *= state.spMult;
    rate *= bondMods().spMult;
    return rate;
  }

  function getSupportCdMult() {
    let mult = relicMods().supCd * bondMods().supCdMult;
    const pti = state.supports.ptilopsis;
    if (pti) {
      mult *= [0.92, 0.88, 0.84, 0.78, 0.72][Math.min(4, pti.level - 1)];
    }
    if (hasRelic('overclock_chip')) mult *= 0.8;
    if (state.supCdMult) mult *= state.supCdMult;
    return mult;
  }

  function tryDash() {
    const p = state.player;
    if (p.dashCd > 0 || p.stunTimer > 0) return;
    p.dashMaxCd = getDashMaxCd();
    p.dashCd = p.dashMaxCd;
    p.dashTimer = 0.22;
    p.invuln = Math.max(p.invuln, 0.3);

    let dx = 0;
    let dy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      p.dashDx = dx / len;
      p.dashDy = dy / len;
    } else if (touchJoy.active && (touchJoy.dx !== 0 || touchJoy.dy !== 0)) {
      p.dashDx = touchJoy.dx;
      p.dashDy = touchJoy.dy;
    } else {
      p.dashDx = Math.cos(p.facing);
      p.dashDy = Math.sin(p.facing);
    }

    window.ARK.Audio.dash();
    spawnBurst(p.x, p.y, '#00d8ff', 10, 150);
    // 迅捷 Ⅱ/Ⅲ：闪避后短时间强化伤害
    const swMods = bondMods();
    if (swMods.swiftDur > 0) p.swiftBuffTimer = swMods.swiftDur;

    if (hasRelic('shattered_crown')) {
      state.zones.push({ type: 'ring', x: p.x, y: p.y, r: 125, life: 0.32, maxLife: 0.32, color: '#eab308' });
      damageEnemiesInRadius(p.x, p.y, 125, 55, 'arts', { stun: 0.6 });
    }
  }

  function tryCastSkill() {
    const p = state.player;
    if (p.sp < p.spMax || p.skillTimer > 0) return;
    p.sp = 0;
    const durBonus = hasRelic('overclock_chip') ? 1.5 : 0;
    p.skillTimer = state.leadDef.skillDur + durBonus;
    p.skillTick = 0;
    if (hasRelic('black_tulip') && p.hp > 10) {
      const cost = Math.max(1, Math.round(p.hp * 0.1));
      p.hp = Math.max(1, p.hp - cost);
      spawnDmgNum(p.x, p.y - 26, `-${cost} 郁`, '#c084fc', false);
    }
    state.shake = Math.max(state.shake, 11);
    state.hitstop = Math.max(state.hitstop || 0, 0.055);
    window.ARK.Audio.skill();
    if (uiCallbacks.onSkillCutin) uiCallbacks.onSkillCutin(state.leadDef);
    spawnBurst(p.x, p.y, state.leadDef.color, 28, 280);

    // Wis'adel summons 2 Revenant Shadow floating turrets
    if (state.leadId === 'wisadel') {
      state.turrets = [
        { ox: -52, oy: -42, timer: 0.15, life: p.skillTimer },
        { ox: 52, oy: -42, timer: 0.35, life: p.skillTimer }
      ];
    }
  }

  function findNearestEnemy(x, y, maxDist) {
    let best = null;
    let bestD2 = (maxDist || 900) * (maxDist || 900);
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      const dx = e.x - x;
      const dy = e.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = e;
      }
    }
    if (state.boss && state.boss.hp > 0) {
      const dx = state.boss.x - x;
      const dy = state.boss.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) best = state.boss;
    }
    return best;
  }

  let currentDmgSource = 'lead';

  function withDmgSource(src, fn) {
    const prevSrc = currentDmgSource;
    const startIdx = state ? state.playerProjs.length : 0;
    currentDmgSource = src;
    try {
      fn();
    } finally {
      if (state) {
        for (let pi = startIdx; pi < state.playerProjs.length; pi++) {
          if (!state.playerProjs[pi].src) state.playerProjs[pi].src = src;
        }
      }
      currentDmgSource = prevSrc;
    }
  }

  function dealDamage(target, rawDmg, dmgType, opts) {
    if (!target || target._dead || target.hp <= 0) return;
    const rm = relicMods();
    const bm = bondMods();
    const srcKey = (opts && opts.src) || currentDmgSource || 'lead';
    let type = hasRelic('civilight') ? 'true' : (dmgType || 'phys');
    let dmg = rawDmg * getDmgMult(opts && opts.isSkill);

    if (type === 'arts') dmg *= rm.arts * bm.artsDmg;
    else if (type === 'phys') dmg *= rm.phys * bm.physDmg;
    else if (type === 'true') dmg *= rm.trueDmg;

    if (target.calcified && type === 'arts') {
      dmg *= 1.4;
    }
    if (target.fragilePct > 0) {
      dmg *= 1 + target.fragilePct;
    }
    if (hasRelic('magma_core') && type === 'arts') {
      dmg *= 1.22;
    }
    if (hasRelic('mon3tr_crystal') && type === 'true') {
      dmg *= 1.3;
    }
    const isDebuffed = (target.slowTimer > 0) || (target.burnTimer > 0) || (target.poisonTimer > 0) || (target.silenceTimer > 0);
    if (hasRelic('venom_vial') && isDebuffed) {
      dmg *= 1.25;
    }
    if (bm.eliteTargetDmg !== 1 && (target.isElite || target.isBoss)) {
      dmg *= bm.eliteTargetDmg;
    }
    // 支援位增伤：藏品「虹彩棱镜」+ 维多利亚盟约；「绝技」额外强化精二/觉醒支援位
    const supState = state.supports ? state.supports[srcKey] : null;
    if (supState) {
      if (rm.supDmg !== 1) dmg *= rm.supDmg;
      if (bm.supDmg !== 1) dmg *= bm.supDmg;
      if (bm.eliteSupDmg !== 1 && (supState.level >= 5 || supState.evolved)) dmg *= bm.eliteSupDmg;
    }
    // 精准：只强化带【精准】标签的干员（主控或支援位）
    const isPrecise = sourceHasBond(srcKey, 'precision');
    if (isPrecise && bm.preciseDmg !== 1) dmg *= bm.preciseDmg;
    // 独行：仅全队唯一一名【独行】干员获得增伤
    const soloMember = activeSoloMember();
    if (soloMember && soloMember === srcKey && bm.soloDmg !== 1) dmg *= 1 + (bm.soloDmg - 1);
    // 迅捷：主控闪避后的短时增伤
    if (srcKey === 'lead' && state.player.swiftBuffTimer > 0 && bm.swiftDmg > 0) {
      dmg *= 1 + bm.swiftDmg;
    }

    let isCrit = false;
    let critChance = (hasRelic('rusty_blade') ? 0.25 : 0) + rm.critC + bm.critC;
    let critD = rm.critD + bm.critD;
    if (isPrecise) {
      critChance += bm.preciseCritC;
      critD += bm.preciseCritD;
    }
    if (type === 'phys' && critChance > 0 && Math.random() < critChance) {
      dmg *= 1.65 + critD;
      isCrit = true;
    }

    if (type === 'phys') {
      dmg = Math.max(dmg * 0.12, dmg - (target.def || 0));
    } else if (type === 'arts') {
      // 奥术 Ⅱ/Ⅲ：法术命中逐层削减法抗
      if (bm.resShredStep > 0) {
        target.bondResShred = Math.min(bm.resShredCap, (target.bondResShred || 0) + bm.resShredStep);
      }
      let res = Math.max(0, (target.res || 0) - (target.resShred || 0) - (target.bondResShred || 0));
      if (state.leadId === 'surtr') res = Math.max(0, res - 15);
      dmg = Math.max(dmg * 0.1, dmg * (1 - res / 100));
    }

    dmg = Math.max(1, Math.round(dmg));
    target.hp -= dmg;
    target.flash = 0.7;
    if (state && state.dmgBySource) {
      state.dmgBySource[srcKey] = (state.dmgBySource[srcKey] || 0) + dmg;
    }

    if (opts && opts.slow) {
      target.slowTimer = Math.max(target.slowTimer || 0, opts.slow);
    }
    if (opts && opts.stun) {
      target.stunTimer = Math.max(target.stunTimer || 0, target.isBoss ? opts.stun * 0.35 : opts.stun);
    }
    if (opts && opts.silence) {
      target.silenceTimer = Math.max(target.silenceTimer || 0, opts.silence);
    }
    if (opts && opts.resShred) {
      target.resShred = Math.max(target.resShred || 0, opts.resShred);
    }
    if (opts && opts.poison) {
      target.poisonTimer = 4.0;
      target.poisonDps = Math.min(120, (target.poisonDps || 0) + opts.poison);
    } else if (hasRelic('venom_vial') && Math.random() < 0.2) {
      target.poisonTimer = 3.5;
      target.poisonDps = Math.min(90, (target.poisonDps || 0) + 10);
    }
    if ((opts && opts.burn) || ((type === 'arts' || type === 'true') && hasRelic('radiant_weep'))) {
      target.burnTimer = 3.0;
      const baseBurn = hasRelic('magma_core') ? 24 : 12;
      target.burnDps = Math.max(target.burnDps || 0, baseBurn);
    }

    if (isCrit && !(opts && opts.noSplash)) {
      spawnBurst(target.x, target.y, '#fb923c', 6, 120);
      const enemies = state.enemies;
      for (let i = 0; i < enemies.length; i++) {
        const other = enemies[i];
        if (other !== target && dist(other.x, other.y, target.x, target.y) < 75) {
          dealDamage(other, rawDmg * 0.4, 'phys', { noSplash: true, src: srcKey });
        }
      }
    }

    const col = type === 'true' ? '#f8fafc' : type === 'arts' ? '#22d3ee' : (isCrit ? '#facc15' : '#fb923c');
    spawnDmgNum(target.x + (Math.random() - 0.5) * 16, target.y - target.radius - 4, dmg + (isCrit ? '!' : ''), col, isCrit || (opts && opts.big));

    if (target.hp <= 0) {
      if (target.isBoss) onBossDefeated(target);
      else onEnemyKilled(target, opts);
    }
  }

  function hurtPlayer(rawDmg, nervousAdd) {
    if (!state || state.ended) return;
    const p = state.player;
    if (p.invuln > 0) return;

    const rm = relicMods();
    let dmg = rawDmg * (state.dmgTakenMult || 1) * rm.dmgTaken * bondMods().dmgTaken;
    if (state.leadId === 'silverash' && p.skillTimer > 0) dmg *= 1.25;
    if (hasRelic('rhodes_armor')) dmg = Math.max(1, dmg - 4);
    if (rm.dmgFlat > 0) dmg = Math.max(1, dmg - rm.dmgFlat);

    if (p.shield > 0) {
      const absorbed = Math.min(p.shield, dmg);
      p.shield -= absorbed;
      dmg -= absorbed;
      spawnDmgNum(p.x, p.y - 26, `-${Math.round(absorbed)}盾`, '#38bdf8', false);
    }

    if (dmg > 0) {
      const real = Math.max(1, Math.round(dmg));
      p.hp -= real;
      // Surtr Twilight immortal lock at 1 HP
      if (state.leadId === 'surtr' && p.skillTimer > 0 && p.hp < 1) {
        p.hp = 1;
        spawnDmgNum(p.x, p.y - 24, '黄昏锁血', '#ef4444', true);
      } else {
        p.flash = 0.8;
        state.shake = Math.max(state.shake, 7);
        window.ARK.Audio.hit();
        spawnDmgNum(p.x, p.y - 22, `-${real}`, '#ef4444', true);
      }
    }

    if (nervousAdd) addNervous(nervousAdd);

    if (rm.spOnHit > 0) p.sp = Math.min(p.spMax, p.sp + rm.spOnHit);

    p.invuln = hasRelic('therapy_tape') ? 0.78 : 0.45;

    // Frost Heart retaliatory freeze nova & bullet clear
    if (hasRelic('frost_heart')) {
      state.zones.push({ type: 'ring', x: p.x, y: p.y, r: 165, life: 0.4, maxLife: 0.4, color: '#7dd3fc' });
      for (let j = state.enemyProjs.length - 1; j >= 0; j--) {
        if (dist(p.x, p.y, state.enemyProjs[j].x, state.enemyProjs[j].y) < 165) {
          state.enemyProjs.splice(j, 1);
        }
      }
      damageEnemiesInRadius(p.x, p.y, 165, 22, 'arts', { stun: 1.4, slow: 3.0 });
    }

    // Mlynar Liberator Guard True-damage counter-reflection
    if (state.supports.mlynar) {
      const mSup = state.supports.mlynar;
      const ox = mSup.x != null ? mSup.x : p.x;
      const oy = mSup.y != null ? mSup.y : p.y;
      const reflectDmg = 22 + mSup.level * 10;
      state.zones.push({ type: 'ring', x: p.x, y: p.y, r: 140, life: 0.3, maxLife: 0.3, color: '#fef08a' });
      damageEnemiesInRadius(p.x, p.y, 140, reflectDmg, 'true');
      spawnBurst(ox, oy, '#fde047', 10, 140);
    }

    const pti = state.supports.ptilopsis;
    if (pti && pti.level >= 5 && p.hp > 0 && p.hp / p.maxHp < 0.3 && p.ptilopsisCd <= 0) {
      p.invuln = 2.0;
      healPlayer(Math.round(p.maxHp * 0.28));
      p.ptilopsisCd = 24;
      addToast('白面鸮【脑啡肽】触发：紧急无敌与生命回复！', '#2dd4bf');
      spawnBurst(p.x, p.y, '#2dd4bf', 22, 180);
    }

    if (p.hp <= 0) {
      if (!tryEmergencyRevive()) {
        p.hp = 0;
        endRun(false, 'MISSION FAILED', '干员撤离 · 行动失败', '小队在泰拉的战火中暂时撤离。调整构筑与走位后再战吧。');
      }
    }
  }

  function tryEmergencyRevive() {
    if (!state || !state.revivesLeft || state.revivesLeft <= 0) return false;
    const p = state.player;
    state.revivesLeft--;
    p.hp = Math.max(1, Math.round(p.maxHp * 0.5));
    p.invuln = 2.5;
    p.nervous = 0;
    p.stunTimer = 0;
    state.screenFlash = 0.7;
    state.shake = 14;
    state.hitstop = Math.max(state.hitstop || 0, 0.07);
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 240) {
        const push = (240 - d) + 70;
        const np = clampToWorld(e.x + (dx / (d || 1)) * push, e.y + (dy / (d || 1)) * push, e.radius + 8);
        e.x = np.x;
        e.y = np.y;
        e.stunTimer = Math.max(e.stunTimer || 0, 1.0);
      }
    }
    spawnBurst(p.x, p.y, '#e8eaed', 32, 260);
    window.ARK.Audio.levelUp();
    addToast('【紧急复苏】罗德岛医疗应急装置启动！恢复 50% 生命！', '#f87171');
    if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
    return true;
  }

  function addNervous(amount) {
    const p = state.player;
    const mult = hasRelic('therapy_tape') ? 0.55 : 1;
    p.nervous += amount * mult;
    if (p.nervous >= 100) {
      p.nervous = 0;
      p.stunTimer = 1.1;
      state.shake = 12;
      p.hp -= 28;
      if (state.leadId === 'surtr' && p.skillTimer > 0 && p.hp < 1) p.hp = 1;
      spawnBurst(p.x, p.y, '#a855f7', 24, 210);
      spawnDmgNum(p.x, p.y - 34, '神经损伤爆发 -28!', '#c084fc', true);
      if (p.hp <= 0) {
        if (!tryEmergencyRevive()) {
          p.hp = 0;
          endRun(false, 'MISSION FAILED', '神经崩溃 · 行动失败', '溟痕的低语淹没了理智，下次可留意「精神治疗录像带」。');
        }
      }
    }
  }

  function onEnemyKilled(e, opts) {
    if (!e || e._dead) return;
    e._dead = true;
    e.hp = 0;
    state.kills++;
    if (state.leadId === 'amiya') {
      state.player.sp = Math.min(state.player.spMax, state.player.sp + 3);
    }
    if (state.leadId === 'entelechia') {
      healPlayer(1);
      if (!(opts && opts.fromDeathBurst) && Math.random() < 0.22) {
        const br = 68 * getBlastMult();
        state.zones.push({ type: 'blast', x: e.x, y: e.y, r: br, life: 0.32, maxLife: 0.32, color: '#e11d48' });
        damageEnemiesInRadius(e.x, e.y, br, 24, 'arts', { fromDeathBurst: true });
      }
    }
    if (hasRelic('vampire_fang')) {
      state.vampireCounter++;
      if (state.vampireCounter >= 25) {
        state.vampireCounter = 0;
        state.player.maxHp += 2;
        healPlayer(4);
      }
    }
    if (e.isElite && hasRelic('mon3tr_crystal')) {
      healPlayer(Math.round(state.player.maxHp * 0.2));
    }
    spawnBurst(e.x, e.y, e.color, 9, 130);
    queueSplitSpawns(e);

    state.pickups.push({
      type: 'xp',
      x: e.x + (Math.random() - 0.5) * 14,
      y: e.y + (Math.random() - 0.5) * 14,
      val: e.xp || 12,
      life: 25
    });

    if (e.isElite) {
      state.pickups.push({
        type: 'chest',
        x: e.x,
        y: e.y,
        val: 1,
        life: 90
      });
      addToast('精英单位已掉落【罗德岛宝箱】！', '#facc15');
    } else if (Math.random() < (e.ingotChance || 0.14)) {
      state.pickups.push({
        type: 'ingot',
        x: e.x + (Math.random() - 0.5) * 24,
        y: e.y + (Math.random() - 0.5) * 24,
        val: 2,
        life: 30
      });
    }

    if (e.isElite || Math.random() < 0.045) {
      state.pickups.push({
        type: 'med',
        x: e.x + (Math.random() - 0.5) * 18,
        y: e.y + (Math.random() - 0.5) * 18,
        val: 22,
        life: 30
      });
    }
  }

  function onBossDefeated(boss) {
    window.ARK.Audio.clear();
    spawnBurst(boss.x, boss.y, boss.color, 52, 340);
    state.shake = 18;
    state.hitstop = Math.max(state.hitstop || 0, 0.07);
    const def = window.ARK.DATA.BOSSES[boss.id];

    if (state.endless) {
      state.boss = null;
      state.ingots += 30;
      healPlayer(Math.round(state.player.maxHp * 0.3));
      window.ARK.Audio.setBgmMode('battle');
      addToast(`无尽头目【${boss.name}】击破！+30 源石锭`, '#facc15');
      return;
    }

    let title = def.endingTitle;
    if (state.diffDef && state.diffId !== 'cl0') title += ` [${state.diffDef.shortTag}]`;
    if (state.robbedKannott) title += ' · 「行商噩梦」';
    endRun(true, 'OPERATION CLEAR', title, def.endingDesc, boss.id);
  }

  function nextXpNeed(cur, lv) {
    return lv < 8 ? Math.round(cur * 1.18 + 30) : Math.round(cur * 1.10 + 55);
  }

  function buildDmgStats() {
    if (!state || !state.dmgBySource) return [];
    const D = window.ARK.DATA;
    const entries = Object.keys(state.dmgBySource).map((id) => {
      const dmg = state.dmgBySource[id] || 0;
      if (id === 'lead') {
        return { id: state.leadId, name: state.leadDef.name, color: state.leadDef.color, dmg, isLead: true };
      }
      if (id === 'relic') {
        return { id: 'relic', name: '战术藏品', color: '#c89b3c', dmg, isLead: false };
      }
      const sd = D.SUPPORTS[id];
      return { id, name: sd ? sd.name : id, color: sd ? sd.color : '#9ab3c2', dmg, isLead: false };
    }).filter((e) => e.dmg > 0);
    entries.sort((a, b) => b.dmg - a.dmg);
    const total = entries.reduce((sum, e) => sum + e.dmg, 0) || 1;
    return entries.map((e) => Object.assign(e, { pct: Math.round((e.dmg / total) * 100) }));
  }

  function calcOrundum(victory) {
    let base = Math.floor(state.kills * 0.6) + Math.floor(state.time * 0.45);
    if (victory) base += 120;
    if (state.endless) base += state.endlessBossCount * 60;
    const mult = ((state.diffDef && state.diffDef.orundumMult) || (state.challengeMode ? 1.5 : 1)) * (state.contractOrundum || 1);
    if (mult !== 1) base = Math.round(base * mult);
    return Math.max(20, base);
  }

  function endRun(victory, banner, endingTitle, endingDesc, defeatedBossId, opts) {
    resetTouchJoy();
    clearRunSnapshot();
    window.ARK.Audio.stopBgm();
    state.ended = true;
    state.paused = true;
    if (!victory) window.ARK.Audio.fail();
    if (uiCallbacks.onGameOver) {
      uiCallbacks.onGameOver({
        victory,
        banner,
        endingTitle,
        endingDesc,
        mapId: state.mapId,
        mapName: state.map.name,
        leadName: state.leadDef.name,
        defeatedBossId: defeatedBossId || null,
        time: state.time,
        kills: state.kills,
        ingots: state.ingots,
        level: state.level,
        relics: state.relics.slice(),
        supports: Object.keys(state.supports).map((id) => ({ id, level: state.supports[id].level })),
        dmgStats: buildDmgStats(),
        hadEvolution: !!state.hadEvolution,
        robbedKannott: state.robbedKannott,
        diffId: state.diffId || 'cl0',
        diffTag: (state.diffDef && state.diffDef.shortTag) || 'CL0',
        contractWeight: state.contractWeight || 0,
        contractCount: (state.contracts || []).length,
        contractGradeName: (state.contractGrade && state.contractGrade.name) || '',
        challengeMode: state.challengeMode,
        endless: state.endless,
        endlessBossCount: state.endlessBossCount || 0,
        endlessSettled: !!(opts && opts.settled),
        orundumEarned: calcOrundum(victory)
      });
    }
  }

  const LANE_CENTERS = [0, Math.PI / 2, Math.PI, -Math.PI / 2]; // 东 / 南 / 西 / 北
  const LANE_NAMES = ['东', '南', '西', '北'];

  // 四路进攻：一半的敌人从"主攻方向"压上来（±35°），其余三路零星渗人（±24°），
  // 这样怪群会形成可读的来向，而不是均匀铺满一圈。
  function pickSpawnAngle() {
    const main = state.mainLane || 0;
    const fromMain = Math.random() < 0.5;
    const lane = fromMain ? main : Math.floor(Math.random() * 4);
    const spread = fromMain ? 0.62 : 0.42;
    return LANE_CENTERS[lane] + (Math.random() * 2 - 1) * spread;
  }

  function updateLanes(dt) {
    const p = state.player;
    const lanes = [0, 0, 0, 0];
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      const ang = Math.atan2(e.y - p.y, e.x - p.x);
      const idx = ((Math.round(ang / (Math.PI / 2)) % 4) + 4) % 4;
      lanes[idx]++;
    }
    state.lanes = lanes;
    state.laneTimer -= dt;
    if (state.laneTimer <= 0) {
      state.laneTimer = 30 * (state.laneMult || 1);
      const prev = state.mainLane || 0;
      let best = prev;
      let bestScore = -1;
      for (let i = 0; i < 4; i++) {
        if (i === prev) continue;
        const score = lanes[i] + Math.random() * 8;
        if (score > bestScore) {
          bestScore = score;
          best = i;
        }
      }
      state.mainLane = best;
      addToast(`敌军主攻方向转移：${LANE_NAMES[best]}路压力上升`, '#f97316');
      window.ARK.Audio.bossWarn();
    }
  }

  // 构造敌人实体（位置由调用方给）：普通刷新、分裂体、事件投放共用同一套时间成长公式
  function makeEnemyEntity(def, x, y, isElite, eliteHpMult) {
    const dd = state.diffDef || { hpMult: 1, atkMult: 1, spdMult: 1 };
    // 无尽模式：小怪血量冻结在进入无尽那一刻（不再随时间/波次上涨）；伤害改由 endlessDamageScale 持续抬高
    const hpTime = state.endless ? (state.endlessStartTime != null ? state.endlessStartTime : Math.min(state.time, 480)) : state.time;
    const hpScale = (1 + hpTime / 130 + Math.pow(hpTime / 330, 2)) * (dd.hpMult || 1) * (state.enemyHpMult || 1) * (state.endless ? 1.35 : 1);
    const atkScale = (1 + state.time / 480) * (dd.atkMult || 1) * (state.enemyAtkMult || 1) * (state.endless ? endlessDamageScale(0.32, 0.14, 1.25) : 1);
    const elMult = eliteHpMult || 4.2;
    return {
      id: def.id,
      name: eliteHpMult >= 10 ? `中期强敌·${def.name}` : def.name,
      x: x,
      y: y,
      hp: Math.round(def.hp * hpScale * (isElite ? elMult : 1)),
      maxHp: Math.round(def.hp * hpScale * (isElite ? elMult : 1)),
      atk: Math.round(def.atk * atkScale * (isElite ? 1.35 : 1)),
      speed: def.speed * (isElite ? 1.08 : 1) * (dd.spdMult || 1),
      radius: def.radius + (eliteHpMult >= 10 ? 12 : isElite ? 7 : 0),
      color: isElite ? '#facc15' : def.color,
      icon: def.icon,
      xp: def.xp * (isElite ? 4 : 1),
      res: def.res || 0,
      def: def.def || 0,
      ingotChance: def.ingotChance,
      ranged: def.ranged,
      homing: def.homing,
      mortar: def.mortar,
      explodeOnHit: def.explodeOnHit,
      nervousHit: def.nervousHit || 0,
      shootCd: def.shootCd || 2.5,
      shootTimer: 1 + Math.random() * 1.5,
      projSpeed: def.projSpeed || 200,
      projColor: def.projColor || '#fff',
      isElite: !!isElite,
      flash: 0,
      slowTimer: 0,
      stunTimer: 0,
      silenceTimer: 0,
      burnTimer: 0,
      burnDps: 0
    };
  }

  function spawnEnemy(defId, isElite, eliteHpMult) {
    const def = window.ARK.DATA.ENEMIES[defId];
    if (!def) return;
    const p = state.player;
    const a = pickSpawnAngle();
    const d = 520 + Math.random() * 140;
    const pos = clampToWorld(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 40);
    state.enemies.push(makeEnemyEntity(def, pos.x, pos.y, isElite, eliteHpMult));
  }

  // 被击倒后分裂（如 磨砻 → 2 个木制瑞印、俗心 → 3 个小说卷轴）：
  // 不像刷怪那样从屏幕外走进来，而是稍后在倒下的位置原地冒出来（官方 0.7s 左右延迟）
  function queueSplitSpawns(e) {
    const def = window.ARK.DATA.ENEMIES[e.id];
    const sp = def && def.splitOnDeath;
    if (!sp || !window.ARK.DATA.ENEMIES[sp.id]) return;
    if (!state.pendingSplits) state.pendingSplits = [];
    const count = Math.max(1, sp.count || 1);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.9;
      const rad = count > 1 ? 18 + Math.random() * 14 : 0;
      state.pendingSplits.push({
        id: sp.id,
        x: e.x + Math.cos(a) * rad,
        y: e.y + Math.sin(a) * rad,
        timer: 0.35 + Math.random() * 0.3
      });
    }
  }

  // 精锐波次专用池：MAPS.elites 决定"这一关的精锐长什么样"，
  // 没有配置时退回旧行为（取普通池最后一个，即最硬的那只）
  function elitePool() {
    const m = state.map;
    if (m && Array.isArray(m.elites) && m.elites.length > 0 && window.ARK.DATA.ENEMIES[m.elites[0]]) return m.elites;
    const pool = (m && m.enemies) || [];
    return pool.length ? [pool[pool.length - 1]] : [];
  }

  function pickElite(strongest) {
    const pool = elitePool();
    if (pool.length === 0) return null;
    return strongest ? pool[pool.length - 1] : pool[Math.floor(Math.random() * pool.length)];
  }

  // ===== 分阶段波次（吸血鬼幸存者式）：时间到了才解锁下一批兵种 =====
  function currentPhaseIndex() {
    const ph = state.map && state.map.phases;
    if (!ph || !ph.length) return -1;
    let idx = 0;
    for (let i = 0; i < ph.length; i++) if (state.time >= ph[i].at) idx = i;
    return idx;
  }

  function currentPhase() {
    const idx = currentPhaseIndex();
    if (idx < 0) return null;
    return state.map.phases[idx];
  }

  function phasePool() {
    const ph = currentPhase();
    if (ph && ph.pool && ph.pool.length) return ph.pool;
    return state.map.enemies;
  }

  function announcePhase(idx) {
    const ph = state.map.phases[idx];
    if (!ph) return;
    const prev = idx > 0 ? state.map.phases[idx - 1].pool : [];
    const fresh = (ph.pool || []).filter((id) => prev.indexOf(id) < 0);
    const freshNames = fresh.map((id) => (window.ARK.DATA.ENEMIES[id] || {}).name).filter(Boolean);
    const head = `第 ${idx + 1} 波 · ${ph.name}`;
    addToast(freshNames.length ? `${head}：新敌人【${freshNames.join(' / ')}】出现！` : head, fresh.length ? '#f97316' : '#38bdf8');
    if (ph.elites > 0 && (!state.map.phases[idx - 1] || !state.map.phases[idx - 1].elites)) {
      const eliteNames = elitePool().map((id) => (window.ARK.DATA.ENEMIES[id] || {}).name).filter(Boolean);
      addToast(eliteNames.length ? `精锐单位【${eliteNames.join(' / ')}】加入战场，击破必掉精英宝箱！` : '精锐敌方单位即将加入战场，击破必掉精英宝箱！', '#facc15');
    }
    if (fresh.length || ph.elites > 0) window.ARK.Audio.bossWarn();
  }

  function getActiveBossDef() {
    const map = state.map;
    if (state.endless) {
      const ids = Object.keys(window.ARK.DATA.BOSSES);
      const id = ids[state.endlessBossCount % ids.length];
      return window.ARK.DATA.BOSSES[id];
    }
    const bossId = state.runBossId || map.bossId;
    return window.ARK.DATA.BOSSES[bossId];
  }

  function spawnBoss() {
    window.ARK.Audio.setBgmMode('boss');
    const def = getActiveBossDef();
    const p = state.player;
    const a = -Math.PI / 2;
    const pos = clampToWorld(p.x + Math.cos(a) * 420, p.y + Math.sin(a) * 420, 60);
    const dd = state.diffDef || { hpMult: 1, atkMult: 1, spdMult: 1 };
    const hpMult = (dd.hpMult || 1) * (state.endless ? 1 + state.endlessBossCount * 0.35 : 1);
    const atkMult = (dd.atkMult || 1) * (state.endless ? endlessDamageScale(0.38, 0.12, 1.35) : 1);
    state.endlessBossCount++;

    state.boss = {
      isBoss: true,
      id: def.id,
      name: def.name,
      title: def.title,
      x: pos.x,
      y: pos.y,
      hp: Math.round(def.hp * hpMult),
      maxHp: Math.round(def.hp * hpMult),
      atk: Math.round(def.atk * atkMult),
      speed: def.speed * Math.min(1.15, dd.spdMult || 1),
      radius: def.radius,
      color: def.color,
      res: def.res,
      def: def.def,
      icon: def.icon,
      phase: 1,
      skillTimer: 2.2,
      patternIdx: 0,
      flash: 0,
      slowTimer: 0,
      stunTimer: 0,
      silenceTimer: 0,
      burnTimer: 0,
      burnDps: 0
    };
    addToast(`警告：强敌【${def.name}】已进入战场！`, def.color);
    state.shake = 12;
  }

  const BLOCKING_MODAL_IDS = ['levelup-modal', 'shop-modal', 'encounter-modal', 'chest-modal', 'relic-overflow-modal', 'pause-modal', 'result-modal'];

  function hasBlockingModalOpen() {
    for (let i = 0; i < BLOCKING_MODAL_IDS.length; i++) {
      const node = document.getElementById(BLOCKING_MODAL_IDS[i]);
      if (node && !node.classList.contains('hidden')) return true;
    }
    return false;
  }

  function clearInputState() {
    resetTouchJoy();
    for (const k in keys) {
      if (Object.prototype.hasOwnProperty.call(keys, k)) keys[k] = false;
    }
  }

  function resumeAfterModal() {
    if (!state || state.ended) return;
    if (hasBlockingModalOpen()) {
      state.paused = true;
      return;
    }
    if (state.xp >= state.xpNeed) {
      state.xp -= state.xpNeed;
      state.level++;
      state.xpNeed = nextXpNeed(state.xpNeed, state.level);
      triggerLevelUp();
      return;
    }
    if (state.player) {
      state.player.invuln = Math.max(state.player.invuln, 0.75);
    }
    state.paused = false;
    lastTs = performance.now();
    if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
  }

  function loop(ts) {
    if (!state || !state.running) return;
    const rawDt = (ts - lastTs) / 1000;
    lastTs = ts;

    // Optional frame-rate cap: very large windows make the browser's full-screen
    // composite expensive, and capping the rate is the one lever that cuts *all*
    // per-frame work proportionally. Skipped time is accumulated so physics stays
    // identical - only the number of rendered frames drops.
    let dt;
    if (fpsCap > 0) {
      pendingDt += Math.min(0.25, Math.max(0, rawDt));
      if (pendingDt * 1000 < 1000 / fpsCap - 1.5) {
        if (state && state.running) rafId = requestAnimationFrame(loop);
        return;
      }
      dt = Math.min(0.05, Math.max(0.001, pendingDt));
      pendingDt = 0;
    } else {
      dt = Math.min(0.05, Math.max(0.001, rawDt));
    }

    // One DOM check per frame instead of several (loop + update + render used to each ask)
    const blocked = hasBlockingModalOpen();
    state.modalBlocked = blocked;
    const t0 = performance.now();
    try {
      if (!state.paused && !state.ended && !blocked) {
        if (state.hitstop > 0) {
          state.hitstop = Math.max(0, state.hitstop - dt);
        } else {
          update(dt);
        }
      }
      // Nothing underneath changes while a blocking modal is up: keep the last frame
      // (unless the canvas was just resized/cleared, then we owe exactly one frame)
      if (!blocked || redrawRequested) {
        render();
        redrawRequested = false;
      }
    } catch (err) {
      console.error('[ARK loop error]', err);
    }

    // Frame cost / pacing telemetry + dynamic resolution
    const cost = performance.now() - t0;
    frameCostEma += (cost - frameCostEma) * 0.05;
    if (rawDt > 0.0005) fpsEma += (Math.min(1 / dt, 144) - fpsEma) * 0.05;
    // Dynamic resolution. In-loop timers only see recorded canvas commands - the real
    // raster/compositing cost shows up as a longer rAF interval, so drive the decision
    // from the achieved frame interval instead. The tail (p90) matters as much as the
    // median: a window can hold 60fps on average and still visibly stutter when a
    // quarter of the frames miss their slot on a large viewport.
    if (qualityPreset().adaptive && !blocked && !state.paused && state.running && fpsCap === 0) {
      intervalSamples.push(rawDt > 0 ? rawDt : 0.016);
      if (intervalSamples.length > 90) intervalSamples.shift();
      adaptTimer += Math.min(0.5, rawDt > 0 ? rawDt : 0.016);
      if (adaptTimer >= 1.5 && intervalSamples.length >= 24) {
        adaptTimer = 0;
        const sorted = intervalSamples.slice().sort((a, b) => a - b);
        const medianMs = sorted[Math.floor(sorted.length * 0.5)] * 1000;
        const p90Ms = sorted[Math.max(0, Math.floor(sorted.length * 0.9) - 1)] * 1000;
        if ((medianMs > 21 || p90Ms > 20) && renderScale > 0.5) {
          renderScale = Math.max(0.5, renderScale * 0.85);
          lastDownscaleAt = performance.now();
          intervalSamples.length = 0;
          applyResolution();
        } else if (medianMs < 15 && p90Ms < 16 && renderScale < 1 && performance.now() - lastDownscaleAt > 12000) {
          // Only climbs back on hardware clearly faster than 60Hz, and never right after a
          // drop: this keeps the resolution from visibly pumping up and down.
          renderScale = Math.min(1, renderScale * 1.05);
          intervalSamples.length = 0;
          applyResolution();
        }
      }
    }

    if (state && state.running) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function update(dt) {
    if (!state || state.paused || state.ended || state.modalBlocked) return;
    state.frameStamp = (state.frameStamp || 0) + 1;
    state.time += dt;
    const p = state.player;

    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 28);
    if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt * 2.2);
    if (p.invuln > 0) p.invuln -= dt;
    if (p.flash > 0) p.flash = Math.max(0, p.flash - dt * 4);
    if (p.ptilopsisCd > 0) p.ptilopsisCd -= dt;
    if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);

    // King's Ring shield regen
    if (hasRelic('kings_ring') && p.hp / p.maxHp < 0.3) {
      p.ringTimer += dt;
      if (p.ringTimer >= 6) {
        p.ringTimer = 0;
        p.shield = Math.min(45, p.shield + 25);
        spawnDmgNum(p.x, p.y - 28, '+25 护盾', '#38bdf8', false);
      }
    }

    // White Flower passive regen
    if (hasRelic('white_flower')) {
      state.regenTimer += dt;
      if (state.regenTimer >= 2.0) {
        state.regenTimer = 0;
        healPlayer(3);
      }
    }

    // Lightning Rod periodic bolts
    if (hasRelic('lightning_rod')) {
      state.lightningTimer -= dt;
      if (state.lightningTimer <= 0) {
        state.lightningTimer = 4.0;
        const pool = enemyList();
        if (pool.length > 0) {
          withDmgSource('relic', () => {
            pool.slice().sort(() => Math.random() - 0.5).slice(0, 3).forEach((t) => {
              state.beams.push({ x1: t.x, y1: t.y - 260, x2: t.x, y2: t.y, color: '#60a5fa', style: 'lightning', life: 0.25, maxLife: 0.25 });
              dealDamage(t, 78, 'arts', { stun: 0.45 });
            });
          });
        }
      }
    }

    // Timeline events (8-minute arc)
    if (!state.endless) {
      if (!state.timelineDone.enc1 && state.time >= TIMELINE.enc1) {
        state.timelineDone.enc1 = true;
        triggerEncounter(false);
        return;
      }
      if (!state.timelineDone.shop1 && state.time >= TIMELINE.shop1) {
        state.timelineDone.shop1 = true;
        triggerShop();
        return;
      }
      if (!state.timelineDone.midBoss && state.time >= TIMELINE.midBoss) {
        state.timelineDone.midBoss = true;
        const pool = state.map.enemies;
        const eliteId = pickElite(true) || pool[pool.length - 1];
        spawnEnemy(eliteId, true, 12);
        addToast('警告：中期精英强敌降临！击破必掉精英宝箱！', '#f59e0b');
        window.ARK.Audio.bossWarn();
      }
      if (!state.timelineDone.enc2 && state.time >= TIMELINE.enc2) {
        state.timelineDone.enc2 = true;
        triggerEncounter(state.mapId === 'chernobog');
        return;
      }
      if (!state.timelineDone.shop2 && state.time >= TIMELINE.shop2) {
        state.timelineDone.shop2 = true;
        triggerShop();
        return;
      }
      if (!state.timelineDone.enc3 && state.time >= TIMELINE.enc3) {
        state.timelineDone.enc3 = true;
        triggerEncounter(false);
        return;
      }
      const bossAt = TIMELINE.boss + (state.bossDelay || 0);
      if (!state.timelineDone.bossWarn && state.time >= bossAt - 3) {
        state.timelineDone.bossWarn = true;
        window.ARK.Audio.bossWarn();
        if (uiCallbacks.onBossWarning) uiCallbacks.onBossWarning(getActiveBossDef());
      }
      if (!state.timelineDone.boss && state.time >= bossAt) {
        state.timelineDone.boss = true;
        spawnBoss();
      }
    } else if (!state.boss) {
      state.endlessBossTimer -= dt;
      if (state.endlessBossTimer <= 0) {
        state.endlessBossTimer = 75;
        window.ARK.Audio.bossWarn();
        if (uiCallbacks.onBossWarning) uiCallbacks.onBossWarning(getActiveBossDef());
        spawnBoss();
      }
    }

    updateHazards(dt);
    updateProps(dt);
    updatePOIs();
    updateAmbients(dt);

    // Move player
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      const dashSpd = 690;
      const dpos = clampToWorld(p.x + p.dashDx * dashSpd * dt, p.y + p.dashDy * dashSpd * dt, p.radius + 10);
      p.x = dpos.x;
      p.y = dpos.y;
      state.afterimages.push({ x: p.x, y: p.y, r: p.radius, color: state.leadDef.color, life: 0.24, maxLife: 0.24 });
    } else if (p.stunTimer > 0) {
      p.stunTimer -= dt;
    } else {
      let mx = 0;
      let my = 0;
      if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) my += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) mx += 1;

      if (mx === 0 && my === 0 && touchJoy.active && (Math.abs(touchJoy.dx) > 0.01 || Math.abs(touchJoy.dy) > 0.01)) {
        mx = touchJoy.dx;
        my = touchJoy.dy;
      } else if (mx === 0 && my === 0 && touchCtrlMode === 'follow' && touchFollow.active) {
        const worldTx = state.cam.x - window.innerWidth / 2 + touchFollow.screenX;
        const worldTy = state.cam.y - window.innerHeight / 2 + touchFollow.screenY;
        const dx = worldTx - p.x;
        const dy = worldTy - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 16) {
          mx = dx / d;
          my = dy / d;
        }
      } else if (mx === 0 && my === 0 && mouseFollow) {
        const worldMx = state.cam.x - window.innerWidth / 2 + mouseScreenX;
        const worldMy = state.cam.y - window.innerHeight / 2 + mouseScreenY;
        const dx = worldMx - p.x;
        const dy = worldMy - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 14) {
          mx = dx / d;
          my = dy / d;
        }
      }

      const len = Math.hypot(mx, my);
      state.playerMoving = len > 0.01;
      const speedScale = len > 0 ? Math.min(1, len) : 0;
      if (len > 0) {
        mx = (mx / len) * speedScale;
        my = (my / len) * speedScale;
        p.facing = Math.atan2(my, mx);
      }
      const spd = state.leadDef.speed * getMoveSpeedMult();
      const npos = clampToWorld(p.x + mx * spd * dt, p.y + my * spd * dt, p.radius + 10);
      p.x = npos.x;
      p.y = npos.y;
    }

    // Update visible support formation positions
    const supIds = Object.keys(state.supports);
    supIds.forEach((id, idx) => {
      const s = state.supports[id];
      const ang = state.time * 1.1 + (idx * Math.PI * 2) / Math.max(1, supIds.length);
      const tx = p.x + Math.cos(ang) * 48;
      const ty = p.y + Math.sin(ang) * 48;
      if (s.x == null) {
        s.x = tx;
        s.y = ty;
      } else {
        s.x += (tx - s.x) * Math.min(1, dt * 6);
        s.y += (ty - s.y) * Math.min(1, dt * 6);
      }
    });

    // Camera smooth follow
    state.cam.x += (p.x - state.cam.x) * Math.min(1, dt * 8);
    state.cam.y += (p.y - state.cam.y) * Math.min(1, dt * 8);

    // SP regen
    if (p.skillTimer <= 0 && p.sp < p.spMax) {
      p.sp = Math.min(p.spMax, p.sp + getSpRegenRate() * dt);
    }
    if (autoSkill && p.skillTimer <= 0 && p.sp >= p.spMax) {
      tryCastSkill();
    }
    updateBondPassives(dt);

    withDmgSource('lead', () => updateLeadCombat(dt));
    withDmgSource('lead', () => updateTurrets(dt));
    updateSupports(dt);

    // Rotating tactical wave events every 115s (outside Boss fights)
    if (!state.boss) {
      state.waveEventTimer = (state.waveEventTimer != null ? state.waveEventTimer : 115) - dt;
      if (state.waveEventTimer <= 0) {
        state.waveEventTimer = 115;
        const ev = state.waveEventIdx % 3;
        state.waveEventIdx++;
        if (ev === 0) {
          const eid = state.map.enemies[0];
          for (let k = 0; k < 10; k++) spawnEnemy(eid, false);
          addToast('战术警报：源石虫/先遣队狂潮正在合围！', '#c89b3c');
          window.ARK.Audio.bossWarn();
        } else if (ev === 1) {
          const ang = Math.random() * Math.PI * 2;
          const dpos = clampToWorld(p.x + Math.cos(ang) * 340, p.y + Math.sin(ang) * 340, 48);
          state.pickups.push({ type: 'chest', x: dpos.x, y: dpos.y, val: 1, life: 90 });
          addToast('战术空投：附近出现额外精英补给箱！', '#9ab3c2');
          window.ARK.Audio.pickup();
        } else {
          const eid = pickElite(false) || state.map.enemies[state.map.enemies.length - 1];
          spawnEnemy(eid, true, 1.35);
          spawnEnemy(eid, true, 1.35);
          addToast('高压警戒：2 名精英敌方先遣单位已切入战场！', '#c94a44');
          window.ARK.Audio.bossWarn();
        }
      }
    }

    // Spawn waves (8-minute escalating curve). The late curve is deliberately dense:
    // a capped relic pile means the player's power curve flattens, so pressure has to
    // come from the horde instead of from a single unkillable boss.
    // 四路压力统计 + 主攻方向轮换（读一次敌人表，135 只量级很便宜）
    updateLanes(dt);

    if (!state.boss) {
      if (state.map.phases && state.map.phases.length) {
        const pi = currentPhaseIndex();
        if (state.phaseIdx == null) {
          state.phaseIdx = pi;
          if (pi >= 0) announcePhase(pi);
        } else if (pi !== state.phaseIdx) {
          state.phaseIdx = pi;
          announcePhase(pi);
        }
      }
      state.spawnTimer -= dt;
      const spMult = ((state.diffDef && state.diffDef.spawnMult) || 1) * (state.spawnMulContract || 1);
      const enemyCap = (state.endless ? 160 : 135) + (state.enemyCapBonus || 0);
      const spawnInterval = Math.max(0.16, (1.10 - state.time / 430) / spMult) * (state.endless ? 0.75 : 1);
      if (state.spawnTimer <= 0 && state.enemies.length < enemyCap) {
        state.spawnTimer = spawnInterval;
        const pool = phasePool();
        const ph = currentPhase();
        const batch = state.endless
          ? 5
          : ph
          ? Math.max(1, ph.batch + (state.time > 360 ? 1 : 0))
          : state.time > 360
          ? 5
          : state.time > 240
          ? 4
          : state.time > 150
          ? 3
          : state.time > 60
          ? 2
          : 1;
        const tier = ph ? pool.length : state.time > 240 ? pool.length : state.time > 100 ? Math.min(3, pool.length) : Math.min(2, pool.length);
        for (let i = 0; i < batch; i++) {
          const idx = Math.floor(Math.random() * tier);
          spawnEnemy(pool[idx], false);
        }
      }
      state.eliteTimer -= dt;
      const phaseElites = currentPhase() ? currentPhase().elites : 2;
      if (state.eliteTimer <= 0 && phaseElites > 0) {
        state.eliteTimer = (state.endless ? 24 : state.time > 240 ? 32 : 42) * (state.eliteGapMult || 1);
        const eliteId = pickElite(false) || state.map.enemies[state.map.enemies.length - 1];
        const pair = phaseElites >= 2 && (state.time > (state.eliteDoubleEarly ? 180 : 300) || state.endless);
        spawnEnemy(eliteId, true);
        // Deep into the run a single elite is not a threat any more
        if (pair) spawnEnemy(eliteId, true);
        addToast(`精英敌方单位【${window.ARK.DATA.ENEMIES[eliteId].name}】已出现，击破掉落精英宝箱！`, '#facc15');
      } else if (state.eliteTimer <= 0) {
        // 该阶段还未解锁精锐，短暂等待下一阶段
        state.eliteTimer = 6;
      }
      // Surge waves: a steady trickle reads as "no pressure" even when the numbers are
      // high, so every ~80-105s the whole ring closes in at once.
      state.surgeTimer -= dt;
      if (state.surgeTimer <= 0) {
        state.surgeTimer = (state.time > 300 ? 78 : state.time > 150 ? 90 : 105) * (state.surgeCdMult || 1);
        const pool = phasePool();
        const tier = currentPhase() ? pool.length : state.time > 240 ? pool.length : Math.min(3, pool.length);
        const count = Math.round((state.endless ? 20 : state.time > 300 ? 18 : state.time > 150 ? 14 : 10) * spMult * (state.surgeMult || 1));
        for (let i = 0; i < count; i++) spawnEnemy(pool[Math.floor(Math.random() * tier)], false);
        addToast(`敌军集群突入！${count} 名单位正在合围`, '#f97316');
        window.ARK.Audio.bossWarn();
      }
    } else {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0 && state.enemies.length < 30) {
        state.spawnTimer = 3.0;
        spawnEnemy(state.map.enemies[0], false);
      }
    }

    updateProjectiles(dt);
    updateZones(dt);
    updateEnemies(dt);
    updateBoss(dt);
    if (state.paused || state.ended) return;
    updatePickups(dt);
    updateEffects(dt);

    state.hudTimer += dt;
    if (state.hudTimer >= 0.08) {
      state.hudTimer = 0;
      if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
    }
    state.autoSaveTimer = (state.autoSaveTimer != null ? state.autoSaveTimer : 10) - dt;
    if (state.autoSaveTimer <= 0) {
      state.autoSaveTimer = 10;
      saveRunSnapshot();
    }
  }

  function updateProps(dt) {
    const p = state.player;
    state.propSpawnTimer -= dt;
    if (state.propSpawnTimer <= 0 && state.props.length < 10) {
      state.propSpawnTimer = 5.5;
      spawnSupplyCrate(p.x, p.y, 440 + Math.random() * 260);
    }
    for (let i = state.props.length - 1; i >= 0; i--) {
      const pr = state.props[i];
      if (pr.flash > 0) pr.flash = Math.max(0, pr.flash - dt * 5);
      // Recycle crates left far behind
      if (dist(p.x, p.y, pr.x, pr.y) > 1500) {
        state.props.splice(i, 1);
      }
    }
  }

  function damageProp(pr, idx, rawDmg) {
    pr.hp -= rawDmg;
    pr.flash = 0.8;
    if (pr.hp <= 0) {
      spawnBurst(pr.x, pr.y, '#facc15', 14, 160);
      const roll = Math.random();
      if (roll < 0.28) {
        state.pickups.push({ type: 'magnet', x: pr.x, y: pr.y, val: 1, life: 40 });
      } else if (roll < 0.44) {
        state.pickups.push({ type: 'nuke', x: pr.x, y: pr.y, val: 1, life: 40 });
      } else if (roll < 0.72) {
        state.pickups.push({ type: 'med', x: pr.x, y: pr.y, val: 35, life: 40 });
      } else {
        state.pickups.push({ type: 'ingot', x: pr.x, y: pr.y, val: 10, life: 40 });
      }
      state.props.splice(idx, 1);
    }
  }

  function updatePOIs() {
    const p = state.player;
    for (let i = 0; i < state.worldPOIs.length; i++) {
      const poi = state.worldPOIs[i];
      if (poi.collected) continue;
      if (dist(p.x, p.y, poi.x, poi.y) < p.radius + 32) {
        poi.collected = true;
        window.ARK.Audio.chest();
        spawnBurst(poi.x, poi.y, poi.color, 26, 220);
        if (poi.type === 'patriot_emblem') {
          addRelic('patriot_emblem');
        } else {
          const pool = Object.keys(window.ARK.DATA.RELICS).filter((id) => id !== 'patriot_emblem' && !hasRelic(id));
          if (pool.length > 0) {
            const rid = pool[Math.floor(Math.random() * pool.length)];
            addRelic(rid);
          } else {
            state.ingots += 25;
            addToast('空投补给：获得 25 源石锭！', '#facc15');
          }
        }
      }
    }
  }

  function updateAmbients(dt) {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    const type = state.map.hazardType;
    for (let i = 0; i < state.ambients.length; i++) {
      const a = state.ambients[i];
      if (type === 'halo') {
        a.y -= a.vy * 0.45 * dt;
        a.x += Math.sin(state.time + i) * 14 * dt;
      } else {
        a.x += a.vx * dt;
        a.y += a.vy * dt;
      }
      if (a.y > h + 10) a.y = -10;
      if (a.y < -10) a.y = h + 10;
      if (a.x > w + 10) a.x = -10;
      if (a.x < -10) a.x = w + 10;
    }
  }

  function updateHazards(dt) {
    const p = state.player;
    const type = state.map.hazardType;
    p.inHazardSlow = false;
    p.inHaloBoost = false;
    p.inYanMatch = false;

    if (type === 'ink_duality') {
      state.yanTimer -= dt;
      if (state.yanTimer <= 0) {
        state.yanTimer = 15;
        state.yanMode = state.yanMode === 'bright' ? 'dark' : 'bright';
        // 灵气翻转时，场上已有的画境也跟着换色：地形不会作废，只是匹配关系变了
        for (let k = 0; k < state.hazards.length; k++) {
          const hz = state.hazards[k];
          if (hz.type === 'ink') hz.mode = state.yanMode;
        }
        addToast(`画境灵气切换：当前为【${state.yanMode === 'bright' ? '明 · 青玉' : '晦 · 朱砂'}】`, state.yanMode === 'bright' ? '#10b981' : '#ef4444');
      }
    }

    state.hazardSpawnTimer -= dt;
    if (state.hazardSpawnTimer <= 0) {
      // 节奏带 ±20% 抖动，不再像节拍器一样每次间隔一模一样
      const base = type === 'halo' ? 4.5 : 3.8;
      state.hazardSpawnTimer = base * (0.8 + Math.random() * 0.46);
      if (state.hazards.length < 12) {
        if (type === 'frost') spawnFrostCrystal(p.x, p.y, 190 + Math.random() * 300);
        else if (type === 'nethersea') spawnNetherseaPatch(p.x, p.y, 165 + Math.random() * 280);
        else if (type === 'halo') spawnHaloZone(p.x, p.y, 160 + Math.random() * 260);
        else if (type === 'ink_duality') spawnInkZone(p.x, p.y, 155 + Math.random() * 280, state.yanMode);
      }
    }

    for (let i = state.hazards.length - 1; i >= 0; i--) {
      const h = state.hazards[i];
      h.life -= dt;
      h.pulse += dt * 3;
      h.age = (h.age || 0) + dt;
      // 淡入 1.2s、淡出最后 4s：地形会出现得自然、消失得也自然，不再"啪"一下没掉
      h.alpha = Math.min(1, h.age / 1.2, h.life / 4);
      if (h.life <= 0) {
        state.hazards.splice(i, 1);
        continue;
      }
      const d = dist(p.x, p.y, h.x, h.y);
      // 无限地图：跑远的地形直接回收，名额让给玩家身边，免得身边刷不出新地形
      if (d > 1700) {
        state.hazards.splice(i, 1);
        continue;
      }
      if (d < h.r) {
        if (h.type === 'frost') p.inHazardSlow = true;
        else if (h.type === 'nethersea') addNervous(24 * dt);
        else if (h.type === 'halo') p.inHaloBoost = true;
        else if (h.type === 'ink' && h.mode === state.yanMode) p.inYanMatch = true;
      }
    }

    if (p.inYanMatch) {
      state.yanPulseTimer += dt;
      if (state.yanPulseTimer >= 1.6) {
        state.yanPulseTimer = 0;
        const col = state.yanMode === 'bright' ? '#10b981' : '#ef4444';
        state.zones.push({ type: 'ring', x: p.x, y: p.y, r: 150, life: 0.35, maxLife: 0.35, color: col });
        damageEnemiesInRadius(p.x, p.y, 150, 38, 'arts');
      }
    }
  }

  function updateLeadCombat(dt) {
    const p = state.player;
    const lead = state.leadDef;
    const atkMult = getAtkSpeedMult();

    if (p.skillTimer > 0) {
      p.skillTimer -= dt;
      p.skillTick -= dt;
      if (p.skillTick <= 0) {
        if (state.leadId === 'silverash') {
          p.skillTick = 0.42;
          const target = findNearestEnemy(p.x, p.y, 680);
          const ang = target ? Math.atan2(target.y - p.y, target.x - p.x) : p.facing;
          p.facing = ang;
          const range = 295;
          const halfCone = (65 * Math.PI) / 180;
          state.slashArcs.push({ x: p.x, y: p.y, ang, range, halfCone, life: 0.28, maxLife: 0.28, color: '#e0f2fe', stroke: '#38bdf8' });
          state.shake = Math.max(state.shake, 4);
          damageEnemiesInCone(p.x, p.y, ang, range, halfCone, 82, 'phys', { isSkill: true, big: true });
          window.ARK.Audio.shoot();
        } else if (state.leadId === 'amiya') {
          p.skillTick = 0.22;
          const count = 8;
          const baseAng = state.time * 2.5;
          for (let i = 0; i < count; i++) {
            const a = baseAng + (i * Math.PI * 2) / count;
            state.playerProjs.push({
              x: p.x, y: p.y,
              vx: Math.cos(a) * 430, vy: Math.sin(a) * 430,
              r: 7, dmg: 48, type: 'true', color: '#f8fafc', life: 1.4, pierce: 1, isSkill: true, shape: 'orb'
            });
          }
          window.ARK.Audio.shoot();
        } else if (state.leadId === 'chen') {
          p.skillTick = 0.34;
          const target = findNearestEnemy(p.x, p.y, 480);
          const bx = target ? target.x + (Math.random() - 0.5) * 60 : p.x + (Math.random() - 0.5) * 260;
          const by = target ? target.y + (Math.random() - 0.5) * 60 : p.y + (Math.random() - 0.5) * 260;
          state.zones.push({ type: 'water_pool', x: bx, y: by, r: 108, life: 3.0, maxLife: 3.0, tick: 0 });
          spawnBurst(bx, by, '#38bdf8', 16, 170);
          damageEnemiesInRadius(bx, by, 108, 76, 'phys', { isSkill: true, slow: 2.2, big: true });
          window.ARK.Audio.explosion();
        } else if (state.leadId === 'surtr') {
          p.skillTick = 0.40;
          const target = findNearestEnemy(p.x, p.y, 640);
          const ang = target ? Math.atan2(target.y - p.y, target.x - p.x) : p.facing;
          p.facing = ang;
          const range = 275;
          const halfCone = (78 * Math.PI) / 180;
          state.slashArcs.push({ x: p.x, y: p.y, ang, range, halfCone, life: 0.32, maxLife: 0.32, color: '#fb923c', stroke: '#ef4444' });
          state.shake = Math.max(state.shake, 5);
          damageEnemiesInCone(p.x, p.y, ang, range, halfCone, 96, 'arts', { isSkill: true, big: true, burn: true });
          window.ARK.Audio.explosion();
        } else if (state.leadId === 'wisadel') {
          p.skillTick = 0.48;
          const t = findNearestEnemy(p.x, p.y, 600);
          const tx = t ? t.x + (Math.random() - 0.5) * 70 : p.x + (Math.random() - 0.5) * 280;
          const ty = t ? t.y + (Math.random() - 0.5) * 70 : p.y + (Math.random() - 0.5) * 280;
          const r = 115 * getBlastMult();
          state.zones.push({ type: 'blast', x: tx, y: ty, r, life: 0.45, maxLife: 0.45, color: '#e11d48' });
          spawnBurst(tx, ty, '#facc15', 16, 200);
          damageEnemiesInRadius(tx, ty, r, 86, 'phys', { isSkill: true, big: true });
          window.ARK.Audio.explosion();
        } else if (state.leadId === 'entelechia') {
          p.skillTick = 0.32;
          const range = 195;
          const rot = state.time * 4.5;
          state.slashArcs.push({ x: p.x, y: p.y, ang: rot, range, halfCone: Math.PI, life: 0.26, maxLife: 0.26, color: '#e11d48', stroke: '#fda4af' });
          const hits = damageEnemiesInCone(p.x, p.y, rot, range, Math.PI, 58, 'phys', { isSkill: true, big: true })
            + damageEnemiesInCone(p.x, p.y, rot, range, Math.PI, 36, 'arts', { isSkill: true });
          if (hits > 0) {
            healPlayer(4);
            const br = 72 * getBlastMult();
            const near = state.enemies.filter((e) => dist(p.x, p.y, e.x, e.y) <= range + e.radius).slice(0, 2);
            near.forEach((ne) => {
              state.zones.push({ type: 'blast', x: ne.x, y: ne.y, r: br, life: 0.32, maxLife: 0.32, color: '#be123c' });
              damageEnemiesInRadius(ne.x, ne.y, br, 34, 'arts', { isSkill: true });
            });
          }
          state.shake = Math.max(state.shake, 4);
          window.ARK.Audio.shoot();
        }
      }
      return;
    }

    // Basic auto-attack
    // 近战领队（术战者/收割者）普攻只打近身单位，不产生远程弹道
    const meleeLead = lead.atkMode === 'melee';
    p.atkTimer -= dt * atkMult;
    if (p.atkTimer <= 0) {
      const target = findNearestEnemy(p.x, p.y, meleeLead ? 185 : 640);
      if (target) {
        p.atkTimer = lead.atkCd;
        const ang = Math.atan2(target.y - p.y, target.x - p.x);
        p.facing = ang;

        if (state.leadId === 'silverash') {
          state.playerProjs.push({
            x: p.x, y: p.y,
            vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520,
            r: 12, dmg: lead.atk, type: 'phys', color: '#e0f2fe', life: 1.1, pierce: 1, shape: 'crescent', ang
          });
        } else if (state.leadId === 'amiya') {
          state.playerProjs.push({
            x: p.x, y: p.y,
            vx: Math.cos(ang) * 390, vy: Math.sin(ang) * 390,
            r: 7, dmg: lead.atk, type: 'arts', color: '#22d3ee', life: 1.6, homing: true, pierce: 0, shape: 'orb'
          });
        } else if (state.leadId === 'chen') {
          const shots = Math.random() < 0.25 ? 2 : 1;
          for (let s = 0; s < shots; s++) {
            for (let k = -2; k <= 2; k++) {
              const a = ang + k * 0.14 + s * 0.05;
              state.playerProjs.push({
                x: p.x, y: p.y,
                vx: Math.cos(a) * 460, vy: Math.sin(a) * 460,
                r: 6, dmg: lead.atk, type: 'phys', color: '#38bdf8', life: 0.65, slow: 1.2, pierce: 0, shape: 'bolt'
              });
            }
          }
        } else if (state.leadId === 'surtr') {
          // 术战者贴身炽焰斩：范围只有一格多，不再发射远程火波
          const range = 168;
          const halfCone = (64 * Math.PI) / 180;
          state.slashArcs.push({ x: p.x, y: p.y, ang, range, halfCone, life: 0.2, maxLife: 0.2, color: '#fb923c', stroke: '#fecaca' });
          const hits = damageEnemiesInCone(p.x, p.y, ang, range, halfCone, lead.atk, 'arts', { burn: true });
          if (hits > 0) spawnBurst(target.x, target.y, '#fdba74', 6, 120);
        } else if (state.leadId === 'wisadel') {
          state.playerProjs.push({
            x: p.x, y: p.y,
            vx: Math.cos(ang) * 420, vy: Math.sin(ang) * 420,
            r: 9, dmg: lead.atk, type: 'phys', color: '#facc15', life: 1.0, explodeR: 72 * getBlastMult(), pierce: 0, shape: 'grenade'
          });
        } else if (state.leadId === 'entelechia') {
          const range = 145;
          const halfCone = (55 * Math.PI) / 180;
          state.slashArcs.push({ x: p.x, y: p.y, ang, range, halfCone, life: 0.22, maxLife: 0.22, color: '#e11d48', stroke: '#fda4af' });
          const hits = damageEnemiesInCone(p.x, p.y, ang, range, halfCone, lead.atk, 'phys');
          if (hits > 0) {
            healPlayer(2);
            if (Math.random() < 0.2) {
              const br = 68 * getBlastMult();
              state.zones.push({ type: 'blast', x: target.x, y: target.y, r: br, life: 0.3, maxLife: 0.3, color: '#e11d48' });
              damageEnemiesInRadius(target.x, target.y, br, Math.round(lead.atk * 0.9), 'arts');
            }
          }
        }
        window.ARK.Audio.shoot();
      }
    }
  }

  function updateTurrets(dt) {
    const p = state.player;
    for (let i = state.turrets.length - 1; i >= 0; i--) {
      const tr = state.turrets[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        state.turrets.splice(i, 1);
        continue;
      }
      tr.timer -= dt;
      if (tr.timer <= 0) {
        const tx = p.x + tr.ox;
        const ty = p.y + tr.oy;
        const target = findNearestEnemy(tx, ty, 640);
        if (target) {
          tr.timer = 0.62;
          const a = Math.atan2(target.y - ty, target.x - tx);
          state.playerProjs.push({
            x: tx, y: ty,
            vx: Math.cos(a) * 470, vy: Math.sin(a) * 470,
            r: 8, dmg: 34, type: 'phys', color: '#fb7185', life: 1.0, explodeR: 76 * getBlastMult(), isSkill: true, pierce: 0, shape: 'grenade'
          });
        }
      }
    }
  }

  function updateSupports(dt) {
    const p = state.player;
    const cdMult = getSupportCdMult();
    const atkMult = getAtkSpeedMult();

    if (state.supports.exusiai) {
      withDmgSource('exusiai', () => {
      const sup = state.supports.exusiai;
      const lv = sup.level;
      sup.timer -= dt * atkMult;
      if (sup.timer <= 0) {
        const t = findNearestEnemy(p.x, p.y, 620);
        if (t) {
          sup.timer = (sup.evolved ? 0.44 : [0.88, 0.80, 0.74, 0.68, 0.60][Math.min(4, lv - 1)]) * cdMult;
          const count = sup.evolved ? 8 : [2, 2, 3, 4, 5][Math.min(4, lv - 1)];
          const ox = sup.x != null ? sup.x : p.x;
          const oy = sup.y != null ? sup.y : p.y;
          const ang = Math.atan2(t.y - oy, t.x - ox);
          for (let i = 0; i < count; i++) {
            const spread = (i - (count - 1) / 2) * (sup.evolved ? 0.065 : 0.08);
            state.playerProjs.push({
              x: ox, y: oy,
              vx: Math.cos(ang + spread) * 620, vy: Math.sin(ang + spread) * 620,
              r: sup.evolved ? 6 : 5, dmg: sup.evolved ? 34 : [12, 15, 17, 20, 24][Math.min(4, lv - 1)],
              type: 'phys', color: sup.evolved ? '#facc15' : '#f87171', life: 1.05, pierce: sup.evolved ? 4 : lv >= 5 ? 2 : lv >= 4 ? 1 : 0, shape: 'bolt'
            });
          }
        }
      }
          });
    }

    if (state.supports.eyja) {
      withDmgSource('eyja', () => {
      const sup = state.supports.eyja;
      const lv = sup.level;
      sup.timer -= dt;
      if (sup.timer <= 0) {
        if (sup.evolved) {
          sup.timer = 0.72 * cdMult;
          for (let m = 0; m < 3; m++) {
            const t = findNearestEnemy(p.x, p.y, 600);
            const tx = t ? t.x + (Math.random() - 0.5) * 200 : p.x + (Math.random() - 0.5) * 420;
            const ty = t ? t.y + (Math.random() - 0.5) * 200 : p.y + (Math.random() - 0.5) * 420;
            state.zones.push({ type: 'blast', x: tx, y: ty, r: 122, life: 0.5, maxLife: 0.5, color: '#ea580c' });
            damageEnemiesInRadius(tx, ty, 122, 85, 'arts', { burn: true, big: true });
          }
        } else if (lv >= 5) {
          sup.timer = 0.56 * cdMult;
          const t = findNearestEnemy(p.x, p.y, 560);
          const tx = t ? t.x + (Math.random() - 0.5) * 90 : p.x + (Math.random() - 0.5) * 320;
          const ty = t ? t.y + (Math.random() - 0.5) * 90 : p.y + (Math.random() - 0.5) * 320;
          state.zones.push({ type: 'blast', x: tx, y: ty, r: 98, life: 0.45, maxLife: 0.45, color: '#f97316' });
          damageEnemiesInRadius(tx, ty, 98, 60, 'arts', { burn: true });
        } else {
          const t = findNearestEnemy(p.x, p.y, 560);
          if (t) {
            sup.timer = [2.6, 2.3, 2.0, 1.75][Math.min(3, lv - 1)] * cdMult;
            const r = [80, 92, 102, 114][Math.min(3, lv - 1)];
            state.zones.push({ type: 'blast', x: t.x, y: t.y, r, life: 0.45, maxLife: 0.45, color: '#fb923c' });
            damageEnemiesInRadius(t.x, t.y, r, [32, 40, 48, 56][Math.min(3, lv - 1)], 'arts', { burn: lv >= 3 });
          }
        }
      }
          });
    }

    if (state.supports.hoshiguma) {
      withDmgSource('hoshiguma', () => {
      const sup = state.supports.hoshiguma;
      const lv = sup.level;
      const shieldCount = sup.evolved ? 6 : [2, 2, 3, 3, 4][Math.min(4, lv - 1)];
      const orbitR = sup.evolved ? 104 : [72, 74, 78, 86, 90][Math.min(4, lv - 1)];
      const speed = sup.evolved ? 6.8 : [2.6, 3.2, 3.8, 4.5, 5.4][Math.min(4, lv - 1)];
      const dmg = sup.evolved ? 56 : [14, 18, 23, 28, 36][Math.min(4, lv - 1)];

      for (let i = 0; i < shieldCount; i++) {
        const a = state.time * speed + (i * Math.PI * 2) / shieldCount;
        const sx = p.x + Math.cos(a) * orbitR;
        const sy = p.y + Math.sin(a) * orbitR;

        for (let j = state.enemyProjs.length - 1; j >= 0; j--) {
          const ep = state.enemyProjs[j];
          if (dist(sx, sy, ep.x, ep.y) < (sup.evolved ? 36 : 28) + ep.r) {
            spawnBurst(ep.x, ep.y, '#22c55e', 4, 80);
            state.enemyProjs.splice(j, 1);
          }
        }

        for (let j = 0; j < state.enemies.length; j++) {
          const e = state.enemies[j];
          if (dist(sx, sy, e.x, e.y) < (sup.evolved ? 30 : 24) + e.radius) {
            const ka = Math.atan2(e.y - p.y, e.x - p.x);
            e.x += Math.cos(ka) * 14;
            e.y += Math.sin(ka) * 14;
            if (!e.shieldHitCd || e.shieldHitCd <= 0) {
              e.shieldHitCd = sup.evolved ? 0.2 : lv >= 5 ? 0.28 : 0.45;
              dealDamage(e, dmg, 'phys');
            }
          }
        }
      }
          });
    }

    if (state.supports.saria) {
      withDmgSource('saria', () => {
      const sup = state.supports.saria;
      const lv = sup.level;
      sup.timer -= dt;
      if (sup.timer <= 0) {
        sup.timer = [7.0, 6.4, 5.8, 5.4, 5.0][Math.min(4, lv - 1)] * cdMult;
        const healAmt = [10, 14, 18, 21, 26][Math.min(4, lv - 1)];
        const r = [135, 155, 180, 210, 245][Math.min(4, lv - 1)];
        healPlayer(healAmt);
        state.zones.push({
          type: 'saria_aura', x: p.x, y: p.y, r,
          life: lv >= 5 ? 2.8 : 0.75, maxLife: lv >= 5 ? 2.8 : 0.75,
          color: '#eab308', calcify: lv >= 5
        });
        const all = enemyList();
        all.forEach((e) => {
          if (dist(p.x, p.y, e.x, e.y) < r) {
            e.slowTimer = Math.max(e.slowTimer || 0, lv >= 4 ? 3.5 : 2.4);
            if (lv >= 5) e.calcified = true;
          }
        });
      }
          });
    }

    if (state.supports.texas) {
      withDmgSource('texas', () => {
      const sup = state.supports.texas;
      const lv = sup.level;
      sup.timer -= dt;
      if (sup.timer <= 0) {
        sup.timer = (sup.evolved ? 3.8 : [6.5, 5.9, 5.3, 4.8, 4.2][Math.min(4, lv - 1)]) * cdMult;
        const r = sup.evolved ? 520 : lv >= 5 ? 340 : 190 + lv * 22;
        const dmg = sup.evolved ? 150 : [36, 48, 60, 74, 92][Math.min(4, lv - 1)];
        state.zones.push({ type: 'sword_rain', x: p.x, y: p.y, r, life: 0.72, maxLife: 0.72, color: sup.evolved ? '#facc15' : '#818cf8' });
        for (let k = 0; k < (sup.evolved ? 26 : lv >= 5 ? 18 : 8 + lv * 2); k++) {
          const sa = Math.random() * Math.PI * 2;
          const sd = Math.random() * r * 0.9;
          state.fallingSwords.push({
            x: p.x + Math.cos(sa) * sd,
            y: p.y + Math.sin(sa) * sd,
            life: 0.35 + Math.random() * 0.25,
            maxLife: 0.6
          });
        }
        damageEnemiesInRadius(p.x, p.y, r, dmg, 'arts', { stun: sup.evolved ? 2.0 : lv >= 5 ? 1.5 : lv >= 3 ? 1.2 : 0.8, big: true });
        if (sup.evolved) {
          state.ingots += 8;
          spawnDmgNum(p.x, p.y - 34, '+8 黄金源石锭', '#facc15', true);
        } else if (lv >= 5) {
          state.ingots += 3;
          spawnDmgNum(p.x, p.y - 34, '+3 源石锭', '#facc15', false);
        }
        state.shake = Math.max(state.shake, sup.evolved ? 8 : 5);
      }
          });
    }

    if (state.supports.goldenglow) {
      withDmgSource('goldenglow', () => {
      const sup = state.supports.goldenglow;
      const lv = sup.level;
      sup.timer -= dt;
      if (sup.timer <= 0) {
        const count = sup.evolved ? 6 : lv >= 3 ? 3 : 2;
        sup.timer = (sup.evolved ? 0.9 : [1.75, 1.55, 1.4, 1.25, 1.12][Math.min(4, lv - 1)]) * cdMult;
        const ox = sup.x != null ? sup.x : p.x;
        const oy = sup.y != null ? sup.y : p.y;
        const targets = enemyList();
        if (targets.length > 0) {
          targets.slice().sort(() => Math.random() - 0.5).slice(0, count).forEach((t) => {
            state.beams.push({ x1: ox, y1: oy, x2: t.x, y2: t.y, color: sup.evolved ? '#facc15' : '#f472b6', life: 0.25, maxLife: 0.25 });
            dealDamage(t, sup.evolved ? 74 : [22, 28, 34, 42, 48][Math.min(4, lv - 1)], 'arts');
            if (sup.evolved || lv >= 5) {
              const br = sup.evolved ? 95 : 70;
              state.zones.push({ type: 'blast', x: t.x, y: t.y, r: br, life: 0.32, maxLife: 0.32, color: sup.evolved ? '#facc15' : '#f472b6' });
              damageEnemiesInRadius(t.x, t.y, br, sup.evolved ? 48 : 30, 'arts');
            }
          });
        }
      }
          });
    }

    if (state.supports.skalter) {
      withDmgSource('skalter', () => {
      const sup = state.supports.skalter;
      const lv = sup.level;
      sup.timer -= dt;
      if (sup.timer <= 0) {
        sup.timer = [5.5, 5.0, 4.5, 4.0, 2.2][Math.min(4, lv - 1)];
        if (lv < 5) {
          healPlayer(3 + lv);
        } else {
          healPlayer(7);
          state.zones.push({ type: 'ring', x: p.x, y: p.y, r: 205, life: 0.6, maxLife: 0.6, color: '#fb7185' });
          damageEnemiesInRadius(p.x, p.y, 205, 46, 'true');
        }
      }
          });
    }

    if (state.supports.lappland) {
      withDmgSource('lappland', () => {
      const sup = state.supports.lappland;
      const lv = sup.level;
      sup.timer -= dt * atkMult;
      if (sup.timer <= 0) {
        const ox = sup.x != null ? sup.x : p.x;
        const oy = sup.y != null ? sup.y : p.y;
        const t = findNearestEnemy(ox, oy, 560);
        if (t) {
          sup.timer = (sup.evolved ? 1.15 : [2.1, 1.95, 1.8, 1.65, 1.48][Math.min(4, lv - 1)]) * cdMult;
          const base = Math.atan2(t.y - oy, t.x - ox);
          const dirs = sup.evolved
            ? [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4, Math.PI, -Math.PI / 4, -Math.PI / 2, (-3 * Math.PI) / 4]
            : lv >= 5 ? [0, Math.PI / 2, Math.PI, -Math.PI / 2] : lv >= 4 ? [-0.35, 0, 0.35] : [-0.22, 0.22];
          dirs.forEach((off) => {
            const a = base + off;
            state.playerProjs.push({
              x: ox, y: oy,
              vx: Math.cos(a) * 510, vy: Math.sin(a) * 510,
              r: sup.evolved ? 15 : 12,
              dmg: sup.evolved ? 64 : [20, 26, 32, 38, 44][Math.min(4, lv - 1)],
              type: (sup.evolved || lv >= 5) ? 'arts' : 'phys',
              color: sup.evolved ? '#38bdf8' : lv >= 5 ? '#e2e8f0' : '#94a3b8',
              life: sup.evolved ? 1.25 : 1.0,
              pierce: sup.evolved ? 4 : lv >= 3 ? 2 : 0,
              silence: sup.evolved ? 4.5 : lv >= 2 ? 3.0 : 2.5,
              shape: 'crescent',
              ang: a
            });
          });
        }
      }
          });
    }

    // 9 NEW SUPPORT OPERATORS
    if (state.supports.mudrock) {
      withDmgSource('mudrock', () => {
      const sup = state.supports.mudrock;
      const lv = sup.level;
      sup.timer -= dt;
      if (sup.timer <= 0) {
        sup.timer = [8.0, 7.3, 6.5, 6.0, 5.4][Math.min(4, lv - 1)] * cdMult;
        const sh = [10, 14, 17, 20, 28][Math.min(4, lv - 1)];
        p.shield = Math.min(80, p.shield + sh);
        spawnDmgNum(p.x, p.y - 26, `+${sh} 岩盾`, '#a8a29e', false);
        const r = 120 + lv * 18;
        state.zones.push({ type: 'ring', x: p.x, y: p.y, r, life: 0.4, maxLife: 0.4, color: '#a8a29e' });
        damageEnemiesInRadius(p.x, p.y, r, 24 + lv * 10, 'phys', { stun: lv >= 4 ? (lv >= 5 ? 1.6 : 0.8) : 0 });
      }
          });
    }

    if (state.supports.suzuran) {
      withDmgSource('suzuran', () => {
      const sup = state.supports.suzuran;
      const lv = sup.level;
      sup.timer -= dt;
      if (sup.timer <= 0) {
        sup.timer = (sup.evolved ? 4.0 : [7.2, 6.6, 6.0, 5.4, 4.8][Math.min(4, lv - 1)]) * cdMult;
        const r = sup.evolved ? 330 : 155 + lv * 22;
        const fragile = sup.evolved ? 0.5 : [0.15, 0.18, 0.22, 0.28, 0.35][Math.min(4, lv - 1)];
        if (lv >= 2 || sup.evolved) healPlayer(sup.evolved ? 14 : 6);
        state.zones.push({ type: 'saria_aura', x: p.x, y: p.y, r, life: sup.evolved ? 3.8 : 2.6, maxLife: sup.evolved ? 3.8 : 2.6, color: '#fde047' });
        const all = enemyList();
        all.forEach((e) => {
          if (dist(p.x, p.y, e.x, e.y) < r) {
            e.slowTimer = Math.max(e.slowTimer || 0, sup.evolved ? 4.5 : 3.2);
            e.fragilePct = Math.max(e.fragilePct || 0, fragile);
          }
        });
      }
          });
    }

    if (state.supports.ifrit) {
      withDmgSource('ifrit', () => {
      const sup = state.supports.ifrit;
      const lv = sup.level;
      sup.timer -= dt;
      if (sup.timer <= 0) {
        const ox = sup.x != null ? sup.x : p.x;
        const oy = sup.y != null ? sup.y : p.y;
        const t = findNearestEnemy(ox, oy, 640);
        if (t) {
          sup.timer = (sup.evolved ? 1.85 : [2.8, 2.5, 2.25, 2.0, 1.8][Math.min(4, lv - 1)]) * cdMult;
          const base = Math.atan2(t.y - oy, t.x - ox);
          const lanes = sup.evolved ? [-0.26, 0, 0.26] : [0];
          const len = sup.evolved ? 520 : 320 + lv * 32;
          const width = sup.evolved ? 48 : 28 + lv * 4;
          const dmg = sup.evolved ? 96 : 30 + lv * 12;
          lanes.forEach((off) => {
            const a = base + off;
            const ex = ox + Math.cos(a) * len;
            const ey = oy + Math.sin(a) * len;
            state.beams.push({ x1: ox, y1: oy, x2: ex, y2: ey, color: '#f97316', style: 'flame', width: sup.evolved ? 26 : 16 + lv * 2, life: 0.34, maxLife: 0.34 });
            const all = enemyList();
            all.forEach((e) => {
              const px2 = e.x - ox;
              const py2 = e.y - oy;
              const proj = px2 * Math.cos(a) + py2 * Math.sin(a);
              const perp = Math.abs(-px2 * Math.sin(a) + py2 * Math.cos(a));
              if (proj >= 0 && proj <= len && perp <= width + e.radius) {
                dealDamage(e, dmg, 'arts', { burn: true, resShred: lv >= 5 ? 25 : lv >= 3 ? 15 : 0 });
              }
            });
          });
        }
      }
          });
    }

    if (state.supports.kaltsit) {
      withDmgSource('kaltsit', () => {
      const sup = state.supports.kaltsit;
      const lv = sup.level;
      const evolved = !!sup.evolved;
      if (!state.mon3tr) {
        state.mon3tr = { x: p.x + 96, y: p.y, timer: 0.3, healTimer: 5 };
      }
      const m3 = state.mon3tr;
      // 活动半径随等级/觉醒扩大：Lv1 约 348 → Lv5 约 540 → 觉醒 700；Mon3tr 会主动出击，不再只贴着主控
      const leashR = evolved ? 700 : 300 + lv * 48;
      const target = findNearestEnemy(p.x, p.y, leashR);
      let gx;
      let gy;
      if (target) {
        gx = target.x;
        gy = target.y;
      } else {
        // 无敌人时在外圈巡逻（半径也随等级扩大），而不是缩在主控脚边
        const orbitR = evolved ? 250 : Math.min(leashR - 70, 140 + lv * 24);
        gx = p.x + Math.cos(state.time * 1.15) * orbitR;
        gy = p.y + Math.sin(state.time * 1.15) * orbitR * 0.8;
      }
      const mdx = gx - m3.x;
      const mdy = gy - m3.y;
      const md = Math.hypot(mdx, mdy) || 1;
      if (md > (target ? 28 : 22)) {
        const mSpd = evolved ? 430 : 280 + lv * 22;
        const step = Math.min(md, mSpd * dt);
        m3.x += (mdx / md) * step;
        m3.y += (mdy / md) * step;
      }
      // 软牵引到活动半径：超出才拉回边缘，不再瞬移回主控身边
      const dp = Math.hypot(m3.x - p.x, m3.y - p.y);
      if (dp > leashR) {
        m3.x = p.x + ((m3.x - p.x) / dp) * leashR;
        m3.y = p.y + ((m3.y - p.y) / dp) * leashR;
      }
      m3.timer -= dt * atkMult;
      const reach = evolved ? 112 : 92;
      const td = target ? Math.hypot(target.x - m3.x, target.y - m3.y) : Infinity;
      if (target && td < reach && m3.timer <= 0) {
        m3.timer = (evolved ? 0.42 : [1.0, 0.9, 0.82, 0.72, 0.62][Math.min(4, lv - 1)]) * cdMult;
        const dmg = evolved ? 240 : 56 + lv * 28;
        if (evolved || lv >= 4) {
          const r = evolved ? 165 : 95 + lv * 8;
          state.zones.push({ type: 'ring', x: m3.x, y: m3.y, r, life: 0.3, maxLife: 0.3, color: '#10b981' });
          damageEnemiesInRadius(m3.x, m3.y, r, dmg, 'true');
          healPlayer(evolved ? 8 : 5);
        } else {
          dealDamage(target, dmg, 'true');
          healPlayer(5 + lv);
        }
      }
      m3.healTimer -= dt;
      if (lv >= 3 && m3.healTimer <= 0) {
        m3.healTimer = evolved ? 3.5 : 5.0;
        healPlayer(evolved ? 18 : 10 + lv * 2);
      }
          });
    }

    if (state.supports.angelina) {
      withDmgSource('angelina', () => {
      const sup = state.supports.angelina;
      const lv = sup.level;
      sup.timer -= dt * atkMult;
      if (sup.timer <= 0) {
        const ox = sup.x != null ? sup.x : p.x;
        const oy = sup.y != null ? sup.y : p.y;
        const t = findNearestEnemy(ox, oy, 620);
        if (t) {
          sup.timer = [1.8, 1.65, 1.5, 1.38, 1.2][Math.min(4, lv - 1)] * cdMult;
          const cnt = lv >= 5 ? 4 : lv >= 4 ? 3 : lv >= 2 ? 2 : 1;
          const base = Math.atan2(t.y - oy, t.x - ox);
          for (let i = 0; i < cnt; i++) {
            const a = base + (i - (cnt - 1) / 2) * 0.25;
            state.playerProjs.push({
              x: ox, y: oy, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340,
              r: 8, dmg: 18 + lv * 7, type: 'arts', color: '#fb923c', life: 2.0, homing: true, slow: 2.2, pierce: 0, shape: 'orb'
            });
          }
        }
      }
          });
    }

    if (state.supports.mountain) {
      withDmgSource('mountain', () => {
      const sup = state.supports.mountain;
      const lv = sup.level;
      sup.timer -= dt * atkMult;
      if (sup.timer <= 0) {
        sup.timer = [1.45, 1.3, 1.15, 1.0, 0.85][Math.min(4, lv - 1)] * cdMult;
        const r = 92 + lv * 14;
        state.zones.push({ type: 'ring', x: p.x, y: p.y, r, life: 0.26, maxLife: 0.26, color: '#f59e0b' });
        damageEnemiesInRadius(p.x, p.y, r, 22 + lv * 10, 'phys');
        for (let j = 0; j < state.enemies.length; j++) {
          const e = state.enemies[j];
          const ed = dist(p.x, p.y, e.x, e.y);
          if (ed > 0 && ed < r) {
            e.x += ((e.x - p.x) / ed) * (lv >= 4 ? 32 : 20);
            e.y += ((e.y - p.y) / ed) * (lv >= 4 ? 32 : 20);
          }
        }
        if (lv >= 3) healPlayer(lv >= 5 ? 3 : 2);
      }
          });
    }

    if (state.supports.blaze) {
      withDmgSource('blaze', () => {
      const sup = state.supports.blaze;
      const lv = sup.level;
      sup.timer -= dt * atkMult;
      if (sup.timer <= 0) {
        const t = findNearestEnemy(p.x, p.y, 260);
        if (t) {
          sup.timer = [1.35, 1.2, 1.05, 0.92, 0.8][Math.min(4, lv - 1)] * cdMult;
          const ang = Math.atan2(t.y - p.y, t.x - p.x);
          const range = 140 + lv * 22;
          const cone = lv >= 5 ? 1.35 : 0.9;
          state.slashArcs.push({ x: p.x, y: p.y, ang, range, halfCone: cone, life: 0.22, maxLife: 0.22, color: '#fb923c', stroke: '#ef4444' });
          damageEnemiesInCone(p.x, p.y, ang, range, cone, 28 + lv * 11, 'phys', { burn: lv >= 3 });
        }
      }
          });
    }

    if (state.supports.thorns) {
      withDmgSource('thorns', () => {
      const sup = state.supports.thorns;
      const lv = sup.level;
      sup.timer -= dt * atkMult;
      if (sup.timer <= 0) {
        const ox = sup.x != null ? sup.x : p.x;
        const oy = sup.y != null ? sup.y : p.y;
        const t = findNearestEnemy(ox, oy, 640);
        if (t) {
          sup.timer = (sup.evolved ? 0.58 : [1.05, 0.95, 0.82, 0.72, 0.62][Math.min(4, lv - 1)]) * cdMult;
          const cnt = sup.evolved ? 4 : lv >= 5 ? 3 : lv >= 4 ? 2 : 1;
          const base = Math.atan2(t.y - oy, t.x - ox);
          for (let i = 0; i < cnt; i++) {
            const a = base + (i - (cnt - 1) / 2) * 0.1;
            state.playerProjs.push({
              x: ox, y: oy, vx: Math.cos(a) * 580, vy: Math.sin(a) * 580,
              r: sup.evolved ? 7 : 5, dmg: sup.evolved ? 42 : 16 + lv * 6,
              type: 'phys', color: sup.evolved ? '#22d3ee' : '#38bdf8', life: 1.1,
              pierce: sup.evolved ? 4 : lv >= 5 ? 2 : 0, poison: sup.evolved ? 28 : 8 + lv * 4, shape: 'needle'
            });
          }
        }
      }
          });
    }

    if (state.supports.phantom) {
      withDmgSource('phantom', () => {
      const sup = state.supports.phantom;
      const lv = sup.level;
      sup.timer -= dt;
      if (sup.timer <= 0) {
        sup.timer = [4.2, 3.7, 3.3, 2.9, 2.5][Math.min(4, lv - 1)] * cdMult;
        const targets = enemyList();
        if (targets.length > 0) {
          const sorted = targets.slice().sort((a, b) => (b.hp || 0) - (a.hp || 0));
          const hits = lv >= 5 ? 2 : 1;
          for (let h = 0; h < Math.min(hits, sorted.length); h++) {
            const tg = sorted[h];
            state.slashArcs.push({ x: tg.x, y: tg.y, ang: Math.random() * Math.PI * 2, range: 58, halfCone: Math.PI, life: 0.22, maxLife: 0.22, color: '#cbd5e1', stroke: '#94a3b8' });
            const dmg = 55 + lv * 22;
            dealDamage(tg, dmg, 'phys', { stun: lv >= 4 ? 1.2 : 0, big: true });
            if (lv >= 3) damageEnemiesInRadius(tg.x, tg.y, 75, Math.round(dmg * 0.45), 'phys');
          }
        }
      }
          });
    }

    if (state.supports.mlynar) {
      withDmgSource('mlynar', () => {
      const sup = state.supports.mlynar;
      const lv = sup.level;
      const maxCd = (sup.evolved ? 3.4 : [8.0, 7.2, 6.4, 5.6, 4.8][Math.min(4, lv - 1)]) * cdMult;
      sup.maxCd = maxCd;
      if (sup.charge == null) sup.charge = maxCd * 0.45;
      sup.charge += dt;
      if (sup.charge >= maxCd) {
        sup.charge = 0;
        const ox = sup.x != null ? sup.x : p.x;
        const oy = sup.y != null ? sup.y : p.y;
        const count = sup.evolved ? 8 : lv >= 5 ? 4 : lv >= 3 ? 3 : 2;
        const range = sup.evolved ? 340 : 210 + lv * 24;
        const base = state.time * 1.1;
        for (let i = 0; i < count; i++) {
          const ang = base + (i * Math.PI * 2) / count;
          const halfCone = sup.evolved ? 0.56 : 0.48;
          state.slashArcs.push({ x: ox, y: oy, ang, range, halfCone, life: 0.34, maxLife: 0.34, color: '#fef08a', stroke: '#eab308' });
          damageEnemiesInCone(ox, oy, ang, range, halfCone, sup.evolved ? 95 : 44 + lv * 14, 'phys', { isSkill: true, big: true });
          damageEnemiesInCone(ox, oy, ang, range, halfCone, sup.evolved ? 72 : 24 + lv * 10, 'true', { isSkill: true });
        }
        state.zones.push({ type: 'ring', x: ox, y: oy, r: range * 0.72, life: 0.32, maxLife: 0.32, color: '#fef08a' });
        state.shake = Math.max(state.shake, sup.evolved ? 7 : 4.5);
        window.ARK.Audio.explosion();
      }
          });
    }
  }

  function updateProjectiles(dt) {
    const p = state.player;

    for (let i = state.playerProjs.length - 1; i >= 0; i--) {
      const pr = state.playerProjs[i];
      pr.life -= dt;
      if (pr.life <= 0) {
        state.playerProjs.splice(i, 1);
        continue;
      }

      if (pr.homing) {
        const t = findNearestEnemy(pr.x, pr.y, 460);
        if (t) {
          const desired = Math.atan2(t.y - pr.y, t.x - pr.x);
          const spd = Math.hypot(pr.vx, pr.vy);
          pr.vx += (Math.cos(desired) * spd - pr.vx) * Math.min(1, dt * 8);
          pr.vy += (Math.sin(desired) * spd - pr.vy) * Math.min(1, dt * 8);
        }
      }

      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      let hit = false;
      // Check destructible supply crates
      for (let k = state.props.length - 1; k >= 0; k--) {
        const cpr = state.props[k];
        if (dist(pr.x, pr.y, cpr.x, cpr.y) < pr.r + cpr.radius) {
          damageProp(cpr, k, pr.dmg);
          if (pr.pierce <= 0) {
            hit = true;
            break;
          }
        }
      }
      if (hit) {
        state.playerProjs.splice(i, 1);
        continue;
      }

      const targets = enemyList();
      for (let j = 0; j < targets.length; j++) {
        const e = targets[j];
        if (pr.hitIds && pr.hitIds.indexOf(e) !== -1) continue;
        if (dist(pr.x, pr.y, e.x, e.y) < pr.r + e.radius) {
          if (pr.explodeR) {
            state.zones.push({ type: 'blast', x: pr.x, y: pr.y, r: pr.explodeR, life: 0.3, maxLife: 0.3, color: pr.color });
            withDmgSource(pr.src || 'lead', () => {
              damageEnemiesInRadius(pr.x, pr.y, pr.explodeR, pr.dmg, pr.type, { isSkill: pr.isSkill });
            });
            hit = true;
            break;
          }
          dealDamage(e, pr.dmg, pr.type, { slow: pr.slow, isSkill: pr.isSkill, silence: pr.silence, burn: pr.burn, poison: pr.poison, src: pr.src || 'lead' });
          if (pr.pierce > 0) {
            pr.pierce--;
            if (!pr.hitIds) pr.hitIds = [];
            pr.hitIds.push(e);
          } else {
            hit = true;
            break;
          }
        }
      }
      if (hit) state.playerProjs.splice(i, 1);
    }

    for (let i = state.enemyProjs.length - 1; i >= 0; i--) {
      const ep = state.enemyProjs[i];
      ep.life -= dt;
      if (ep.life <= 0) {
        state.enemyProjs.splice(i, 1);
        continue;
      }
      if (ep.homing) {
        const desired = Math.atan2(p.y - ep.y, p.x - ep.x);
        const spd = Math.hypot(ep.vx, ep.vy);
        ep.vx += (Math.cos(desired) * spd - ep.vx) * Math.min(1, dt * 2.2);
        ep.vy += (Math.sin(desired) * spd - ep.vy) * Math.min(1, dt * 2.2);
      }
      ep.x += ep.vx * dt;
      ep.y += ep.vy * dt;

      if (dist(ep.x, ep.y, p.x, p.y) < ep.r + p.radius - 3) {
        hurtPlayer(ep.dmg, ep.nervous || 0);
        state.enemyProjs.splice(i, 1);
      }
    }
  }

  function updateZones(dt) {
    const p = state.player;
    for (let i = state.zones.length - 1; i >= 0; i--) {
      const z = state.zones[i];
      z.life -= dt;

      if (z.type === 'water_pool') {
        z.tick -= dt;
        if (z.tick <= 0) {
          z.tick = 0.55;
          damageEnemiesInRadius(z.x, z.y, z.r, 18, 'phys', { slow: 1.4 });
        }
      } else if (z.type === 'mortar') {
        if (z.life <= 0) {
          spawnBurst(z.x, z.y, z.color || '#f97316', 18, 170);
          if (dist(p.x, p.y, z.x, z.y) < z.r) hurtPlayer(z.dmg || 22, z.nervous || 0);
        }
      } else if (z.type === 'boss_freeze') {
        if (z.life <= 0) {
          spawnBurst(z.x, z.y, '#7dd3fc', 20, 180);
          if (dist(p.x, p.y, z.x, z.y) < z.r) {
            hurtPlayer(z.dmg || 24, 0);
            p.inHazardSlow = true;
          }
        }
      } else if (z.type === 'holy_ritual') {
        // 启圣仪式：站在仪式区内持续受到真实伤害（无需敌方命中判定，直接扣血）
        z.tick -= dt;
        if (z.life > 0 && z.tick <= 0) {
          z.tick = 0.5;
          if (dist(p.x, p.y, z.x, z.y) < z.r) {
            hurtPlayer(z.dmg || 7, 0);
            spawnBurst(p.x, p.y, '#fde047', 6, 90);
          }
        }
      }

      if (z.life <= 0) state.zones.splice(i, 1);
    }
  }

  function updateEnemies(dt) {
    const p = state.player;
    // 分裂体落地：倒计时结束后在死亡位置周围生成（带微量延迟，避免与击杀特效挤在同一帧）
    if (state.pendingSplits && state.pendingSplits.length) {
      for (let i = state.pendingSplits.length - 1; i >= 0; i--) {
        const sp = state.pendingSplits[i];
        sp.timer -= dt;
        if (sp.timer > 0) continue;
        state.pendingSplits.splice(i, 1);
        const sdef = window.ARK.DATA.ENEMIES[sp.id];
        if (!sdef) continue;
        if (state.enemies.length >= 220) continue;
        const spos = clampToWorld(sp.x, sp.y, sdef.radius + 4);
        state.enemies.push(makeEnemyEntity(sdef, spos.x, spos.y, false));
        spawnBurst(spos.x, spos.y, sdef.color, 6, 90);
      }
    }
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (e.hp <= 0) {
        state.enemies.splice(i, 1);
        continue;
      }
      // Despawn enemies far away on infinite maps so hordes stay dense near player
      if (dist(p.x, p.y, e.x, e.y) > 1400) {
        state.enemies.splice(i, 1);
        continue;
      }
      if (e.flash > 0) e.flash = Math.max(0, e.flash - dt * 5);
      if (e.shieldHitCd > 0) e.shieldHitCd -= dt;
      if (e.slowTimer > 0) e.slowTimer -= dt;
      if (e.silenceTimer > 0) e.silenceTimer -= dt;
      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        e.hp -= e.burnDps * dt;
        if (e.hp <= 0) {
          onEnemyKilled(e);
          state.enemies.splice(i, 1);
          continue;
        }
      }
      if (e.poisonTimer > 0) {
        e.poisonTimer -= dt;
        e.hp -= e.poisonDps * dt;
        if (e.hp <= 0) {
          onEnemyKilled(e);
          state.enemies.splice(i, 1);
          continue;
        }
      }
      // Chariot Wheel contact knockback while moving
      if (hasRelic('chariot_wheel') && state.playerMoving && !e.isElite && dist(p.x, p.y, e.x, e.y) < p.radius + e.radius + 24) {
        const ka = Math.atan2(e.y - p.y, e.x - p.x);
        e.x += Math.cos(ka) * 85 * dt;
        e.y += Math.sin(ka) * 85 * dt;
      }

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        continue;
      }

      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const spd = e.speed * (e.slowTimer > 0 ? 0.52 : 1);

      if ((e.ranged || e.mortar) && d < 280) {
        e.x += (dx / d) * spd * 0.25 * dt;
        e.y += (dy / d) * spd * 0.25 * dt;
      } else {
        e.x += (dx / d) * spd * dt;
        e.y += (dy / d) * spd * dt;
      }

      for (let j = i - 1; j >= Math.max(0, i - 6); j--) {
        const o = state.enemies[j];
        const sdx = e.x - o.x;
        const sdy = e.y - o.y;
        const sd = Math.hypot(sdx, sdy);
        const minD = e.radius + o.radius - 2;
        if (sd > 0 && sd < minD) {
          const push = (minD - sd) * 0.25;
          e.x += (sdx / sd) * push;
          e.y += (sdy / sd) * push;
        }
      }

      const cdRate = e.silenceTimer > 0 ? 0.4 : 1;
      if (e.ranged && d < 520) {
        e.shootTimer -= dt * cdRate;
        if (e.shootTimer <= 0) {
          e.shootTimer = e.shootCd;
          const a = Math.atan2(dy, dx);
          state.enemyProjs.push({
            x: e.x, y: e.y,
            vx: Math.cos(a) * e.projSpeed, vy: Math.sin(a) * e.projSpeed,
            r: 6, dmg: e.atk, color: e.projColor, life: 2.8, homing: e.homing, nervous: e.nervousHit
          });
        }
      } else if (e.mortar && d < 540) {
        e.shootTimer -= dt * cdRate;
        if (e.shootTimer <= 0) {
          e.shootTimer = e.shootCd;
          state.zones.push({
            type: 'mortar',
            x: p.x + (Math.random() - 0.5) * 40,
            y: p.y + (Math.random() - 0.5) * 40,
            r: 72, life: 1.25, maxLife: 1.25, dmg: e.atk, color: '#f97316'
          });
        }
      }

      if (d < e.radius + p.radius - 2) {
        hurtPlayer(e.atk, e.nervousHit);
        if (e.explodeOnHit) {
          spawnBurst(e.x, e.y, '#fb7185', 16, 160);
          state.enemies.splice(i, 1);
        }
      }
    }
  }

  function updateBoss(dt) {
    const b = state.boss;
    if (!b || b.hp <= 0) return;
    const p = state.player;
    if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 4);
    if (b.slowTimer > 0) b.slowTimer -= dt;
    if (b.silenceTimer > 0) b.silenceTimer -= dt;
    if (b.burnTimer > 0) {
      b.burnTimer -= dt;
      b.hp -= b.burnDps * dt;
      if (b.hp <= 0) {
        onBossDefeated(b);
        return;
      }
    }

    if (b.phase === 1 && b.hp < b.maxHp * 0.5) {
      b.phase = 2;
      state.shake = 14;
      state.hitstop = Math.max(state.hitstop || 0, 0.06);
      window.ARK.Audio.bossWarn();
      spawnBurst(b.x, b.y, b.color, 36, 290);
      if (b.id === 'frostnova') {
        addToast('【霜星 · 二阶段】“凛冬已至！”——全图冰锁降临！', '#7dd3fc');
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2;
          state.zones.push({ type: 'boss_freeze', x: p.x + Math.cos(ang) * 110, y: p.y + Math.sin(ang) * 110, r: 90, life: 1.35, maxLife: 1.35, dmg: 24, color: '#38bdf8' });
        }
      } else if (b.id === 'patriot') {
        addToast('【爱国者 · 二阶段】“毁灭行军！”——长戟齐射与炮击覆盖！', '#c89b3c');
        fireAimedFan(b.x, b.y, p.x, p.y, 5, 0.16, 400, '#f59e0b', 28);
        state.zones.push({ type: 'mortar', x: p.x, y: p.y, r: 105, life: 1.1, maxLife: 1.1, dmg: 32, color: '#c94a44' });
      } else if (b.id === 'isharmla') {
        addToast('【伊莎玛拉 · 二阶段】“归于溟海！”——溟痕狂潮扩散！', '#c084fc');
        for (let k = 0; k < 3; k++) spawnNetherseaPatch(p.x + (k - 1) * 120, p.y + (Math.random() - 0.5) * 90, 90);
      } else if (b.id === 'andoain') {
        addToast('【安多恩 · 二阶段】“圣光裁决！”——弹幕圣环展开！', '#facc15');
        fireRing(b.x, b.y, 20, 250, '#fde047', 16);
        for (let k = 0; k < 3; k++) state.zones.push({ type: 'mortar', x: p.x + (Math.random() - 0.5) * 180, y: p.y + (Math.random() - 0.5) * 180, r: 80, life: 1.15, maxLife: 1.15, dmg: 22, color: '#c89b3c' });
      } else if (b.id === 'pope') {
        addToast('【“圣徒” · 二阶段】“寻根圣事！”——圣光仪式覆盖战场！', '#fde047');
        fireRing(b.x, b.y, 20, 215, '#fef9c3', 15);
        for (let k = 0; k < 3; k++) {
          const ang = (k * Math.PI * 2) / 3 + state.time * 0.3;
          state.zones.push({ type: 'holy_ritual', x: p.x + Math.cos(ang) * 96, y: p.y + Math.sin(ang) * 96, r: 88, life: 3.0, maxLife: 3.0, dmg: 7, tick: 0.35, color: '#fde047' });
        }
      } else if (b.id === 'dsdevr') {
        addToast('【“屠谕者” · 二阶段】“捕食蜕变！”——海嗣残骸汇聚，定向进化展开！', '#60a5fa');
        fireRing(b.x, b.y, 18, 205, '#60a5fa', 15, 16);
        // 捕食大群：原地召来 2 只深溟猎食者（不占波次刷新名额）
        const stalkerDef = window.ARK.DATA.ENEMIES.deep_stalker;
        if (stalkerDef) {
          for (let k = 0; k < 2 && state.enemies.length < 200; k++) {
            const ang = Math.PI / 2 + k * Math.PI;
            state.enemies.push(makeEnemyEntity(stalkerDef, b.x + Math.cos(ang) * 90, b.y + Math.sin(ang) * 90, false));
          }
        }
        spawnNetherseaPatch(p.x, p.y, 60);
        spawnNetherseaPatch(p.x, p.y, 60);
      } else if (b.id === 'sui') {
        addToast('【岁相 · 二阶段】“远山惊雷！”——天雷与墨焰覆盖战场！', '#facc15');
        fireRing(b.x, b.y, 16, 200, '#fbbf24', 16);
        for (let k = 0; k < 4; k++) {
          state.zones.push({ type: 'mortar', x: p.x + (k === 0 ? 0 : (Math.random() - 0.5) * 240), y: p.y + (k === 0 ? 0 : (Math.random() - 0.5) * 240), r: 86, life: 1.15, maxLife: 1.15, dmg: 28, color: '#facc15' });
        }
      } else if (b.id === 'free') {
        state.yanMode = state.yanMode === 'bright' ? 'dark' : 'bright';
        addToast(`【自在 · 二阶段】“晦明颠倒！”——阵势切换为【${state.yanMode === 'bright' ? '明' : '晦'}】！`, '#e8eaed');
        fireRing(b.x, b.y, 16, 220, '#10b981', 16);
        fireRing(b.x, b.y, 16, 175, '#ef4444', 16);
      } else {
        addToast(`【${b.name}】进入二阶段狂暴！`, '#c94a44');
      }
    }

    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const d = Math.hypot(dx, dy) || 1;
    const spdMult = (b.slowTimer > 0 ? 0.65 : 1) * (b.phase === 2 ? 1.28 : 1);

    if (b.stunTimer > 0) b.stunTimer -= dt;
    else {
      const bpos = clampToWorld(b.x + (dx / d) * b.speed * spdMult * dt, b.y + (dy / d) * b.speed * spdMult * dt, b.radius + 10);
      b.x = bpos.x;
      b.y = bpos.y;
    }

    if (d < b.radius + p.radius) {
      hurtPlayer(b.atk, (b.id === 'isharmla' || b.id === 'dsdevr') ? 18 : 0);
    }

    b.skillTimer -= dt * (b.silenceTimer > 0 ? 0.6 : 1);
    if (b.skillTimer <= 0) {
      b.patternIdx = (b.patternIdx + 1) % 3;
      const bossCdMult = (state.diffDef && state.diffDef.bossCdMult) || 1;
      b.skillTimer = (b.phase === 2 ? 2.1 : 2.9) * bossCdMult;

      if (b.id === 'frostnova') {
        if (b.patternIdx === 0) fireRing(b.x, b.y, b.phase === 2 ? 18 : 12, 220, '#7dd3fc', 16);
        else if (b.patternIdx === 1) {
          for (let k = 0; k < (b.phase === 2 ? 4 : 2); k++) {
            state.zones.push({ type: 'boss_freeze', x: p.x + (Math.random() - 0.5) * 180, y: p.y + (Math.random() - 0.5) * 180, r: 86, life: 1.3, maxLife: 1.3, dmg: 22, color: '#38bdf8' });
          }
        } else fireAimedFan(b.x, b.y, p.x, p.y, 7, 0.16, 280, '#e0f2fe', 17);
      } else if (b.id === 'patriot') {
        if (b.patternIdx === 0) fireAimedFan(b.x, b.y, p.x, p.y, 3, 0.18, 390, '#f59e0b', 28);
        else {
          fireRing(b.x, b.y, b.phase === 2 ? 16 : 10, 200, '#fbbf24', 22);
          state.zones.push({ type: 'mortar', x: p.x, y: p.y, r: 95, life: 1.15, maxLife: 1.15, dmg: 32, color: '#ef4444' });
        }
      } else if (b.id === 'isharmla') {
        if (b.patternIdx === 0) fireRing(b.x, b.y, b.phase === 2 ? 18 : 12, 195, '#a855f7', 15, 16);
        else if (b.patternIdx === 1) {
          spawnNetherseaPatch(p.x, p.y, 90);
          fireAimedFan(b.x, b.y, p.x, p.y, 5, 0.2, 230, '#22d3ee', 14, 18);
        } else spawnNetherseaPatch(p.x, p.y, 40);
      } else if (b.id === 'andoain') {
        if (b.patternIdx === 0) fireRing(b.x, b.y, b.phase === 2 ? 20 : 14, 240, '#fde047', 15);
        else {
          for (let k = 0; k < 3; k++) {
            state.zones.push({ type: 'mortar', x: p.x + (Math.random() - 0.5) * 160, y: p.y + (Math.random() - 0.5) * 160, r: 78, life: 1.2, maxLife: 1.2, dmg: 22, color: '#f59e0b' });
          }
          fireAimedFan(b.x, b.y, p.x, p.y, 5, 0.14, 340, '#fbbf24', 16);
        }
      } else if (b.id === 'pope') {
        if (b.patternIdx === 0) {
          // 启圣仪式：在玩家脚下及周边降下 3×3 格金色仪式区，持续造成真实伤害
          const n = b.phase === 2 ? 3 : 2;
          for (let k = 0; k < n; k++) {
            const ox = k === 0 ? 0 : (Math.random() - 0.5) * 210;
            const oy = k === 0 ? 0 : (Math.random() - 0.5) * 210;
            const life = b.phase === 2 ? 3.0 : 2.5;
            state.zones.push({ type: 'holy_ritual', x: p.x + ox, y: p.y + oy, r: 86, life, maxLife: life, dmg: 7, tick: 0.45, color: '#fde047' });
          }
        } else if (b.patternIdx === 1) {
          // 三重圣光：二阶段三道不同弹速的法术散射，连续命中同一目标
          if (b.phase === 2) {
            fireAimedFan(b.x, b.y, p.x, p.y, 3, 0.12, 340, '#fef9c3', 16);
            fireAimedFan(b.x, b.y, p.x, p.y, 3, 0.12, 290, '#fde68a', 16);
            fireAimedFan(b.x, b.y, p.x, p.y, 3, 0.12, 240, '#fef08a', 16);
          } else {
            fireAimedFan(b.x, b.y, p.x, p.y, 5, 0.16, 290, '#fef9c3', 18);
          }
        } else {
          fireRing(b.x, b.y, b.phase === 2 ? 22 : 14, 205, '#fde68a', 15);
          if (b.phase === 2) fireRing(b.x, b.y, 14, 150, '#ffffff', 14);
        }
      } else if (b.id === 'dsdevr') {
        if (b.patternIdx === 0) {
          // 捕食撕咬：高速窄扇水刃，附带神经损伤
          fireAimedFan(b.x, b.y, p.x, p.y, b.phase === 2 ? 7 : 5, 0.16, 330, '#60a5fa', 17, 15);
        } else if (b.patternIdx === 1) {
          // 溟痕蔓延 + 环涌
          spawnNetherseaPatch(p.x, p.y, 70);
          fireRing(b.x, b.y, b.phase === 2 ? 18 : 12, 200, '#3b82f6', 15, 14);
        } else {
          // 定向进化：二阶段瞬时突进 + 宽扇水弹
          fireAimedFan(b.x, b.y, p.x, p.y, b.phase === 2 ? 9 : 6, 0.22, 250, '#22d3ee', 16, 18);
          if (b.phase === 2) {
            b.x += (p.x - b.x) * 0.12;
            b.y += (p.y - b.y) * 0.12;
          }
        }
      } else if (b.id === 'sui') {
        if (b.patternIdx === 0) {
          // 远山惊雷：玩家脚下与周边降下落雷（延迟落点区）
          const n = b.phase === 2 ? 4 : 3;
          for (let k = 0; k < n; k++) {
            state.zones.push({ type: 'mortar', x: p.x + (k === 0 ? 0 : (Math.random() - 0.5) * 200), y: p.y + (k === 0 ? 0 : (Math.random() - 0.5) * 200), r: 84, life: 1.1, maxLife: 1.1, dmg: 26, color: '#facc15' });
          }
        } else if (b.patternIdx === 1) {
          // 天坠：多段金色坠击弹，二阶段追加第三段
          fireAimedFan(b.x, b.y, p.x, p.y, 3, 0.14, 380, '#fb923c', 18);
          fireAimedFan(b.x, b.y, p.x, p.y, 3, 0.14, 300, '#fde68a', 16);
          if (b.phase === 2) fireAimedFan(b.x, b.y, p.x, p.y, 3, 0.14, 240, '#fca5a5', 14);
        } else {
          // 十方吐纳：大环墨焰，二阶段追加反向慢环
          fireRing(b.x, b.y, b.phase === 2 ? 22 : 14, 210, '#fbbf24', 16);
          if (b.phase === 2) fireRing(b.x, b.y, 14, 155, '#dc2626', 15);
        }
      } else if (b.id === 'free') {
        const col1 = b.patternIdx % 2 === 0 ? '#10b981' : '#ef4444';
        fireRing(b.x, b.y, b.phase === 2 ? 18 : 12, 210, col1, 16);
        if (b.patternIdx === 2) fireAimedFan(b.x, b.y, p.x, p.y, 7, 0.15, 270, '#f8fafc', 17);
      }
    }
  }

  function fireRing(x, y, count, speed, color, dmg, nervous) {
    const offset = state.time * 0.7;
    for (let i = 0; i < count; i++) {
      const a = offset + (i * Math.PI * 2) / count;
      state.enemyProjs.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 7, dmg, color, life: 3.4, nervous: nervous || 0 });
    }
  }

  function fireAimedFan(x, y, tx, ty, count, spread, speed, color, dmg, nervous) {
    const base = Math.atan2(ty - y, tx - x);
    for (let i = 0; i < count; i++) {
      const a = base + (i - (count - 1) / 2) * spread;
      state.enemyProjs.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 7, dmg, color, life: 2.8, nervous: nervous || 0 });
    }
  }

  function updatePickups(dt) {
    const p = state.player;
    const magnetR = (hasRelic('rhodes_medallion') ? 196 : 135) * (state.metaPickupMult || 1);
    for (let i = state.pickups.length - 1; i >= 0; i--) {
      const pk = state.pickups[i];
      pk.life -= dt;
      if (pk.life <= 0) {
        state.pickups.splice(i, 1);
        continue;
      }
      const d = dist(p.x, p.y, pk.x, pk.y);
      const isGlobal = pk.magnetized;
      if (isGlobal || d < magnetR) {
        const pull = isGlobal ? 920 : (1 - d / magnetR) * 420 + 180;
        pk.x += ((p.x - pk.x) / (d || 1)) * pull * dt;
        pk.y += ((p.y - pk.y) / (d || 1)) * pull * dt;
      }
      if (d < p.radius + 16) {
        if (pk.type === 'xp') {
          window.ARK.Audio.pickup();
          const rm = relicMods();
          const xpMult = (hasRelic('rhodes_medallion') ? 1.3 : 1) * (hasRelic('cursed_coin') ? 0.9 : 1) * (state.metaXpMult || 1) * rm.xp;
          state.xp += Math.round(pk.val * xpMult);
          if (state.xp >= state.xpNeed) {
            state.xp -= state.xpNeed;
            state.level++;
            state.xpNeed = nextXpNeed(state.xpNeed, state.level);
            triggerLevelUp();
          }
        } else if (pk.type === 'ingot') {
          window.ARK.Audio.ingot();
          const rm = relicMods();
          const bonus = hasRelic('cursed_coin') ? 1 : 0;
          const gained = Math.max(1, Math.round((pk.val + bonus) * rm.ingotMult + rm.ingotBonus));
          state.ingots += gained;
          spawnDmgNum(p.x, p.y - 24, `+${gained}锭`, '#facc15', false);
        } else if (pk.type === 'med') {
          healPlayer(pk.val);
        } else if (pk.type === 'magnet') {
          window.ARK.Audio.magnet();
          addToast('PRTS 磁吸脉冲！正在回收全图作战记录与源石锭！', '#38bdf8');
          state.pickups.forEach((other) => {
            if (other.type === 'xp' || other.type === 'ingot') other.magnetized = true;
          });
        } else if (pk.type === 'nuke') {
          window.ARK.Audio.nuke();
          state.screenFlash = 0.85;
          state.shake = 14;
          addToast('战术震撼弹引爆：清除当前屏幕所有常规敌人！', '#facc15');
          for (let j = state.enemies.length - 1; j >= 0; j--) {
            const en = state.enemies[j];
            if (!en._dead && !en.isElite && dist(p.x, p.y, en.x, en.y) < 760) {
              en.hp = 0;
              state.enemies.splice(j, 1);
              onEnemyKilled(en, { fromDeathBurst: true });
            }
          }
          if (state.boss && state.boss.hp > 0) dealDamage(state.boss, 250, 'true', { big: true });
        } else if (pk.type === 'chest') {
          openEliteChest();
        }
        state.pickups.splice(i, 1);
        if (state.paused || state.ended) break;
      }
    }
  }

  function updateEffects(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.dmgNums.length - 1; i >= 0; i--) {
      const dn = state.dmgNums[i];
      dn.life -= dt;
      dn.y += dn.vy * dt;
      if (dn.life <= 0) state.dmgNums.splice(i, 1);
    }
    for (let i = state.slashArcs.length - 1; i >= 0; i--) {
      state.slashArcs[i].life -= dt;
      if (state.slashArcs[i].life <= 0) state.slashArcs.splice(i, 1);
    }
    for (let i = state.beams.length - 1; i >= 0; i--) {
      state.beams[i].life -= dt;
      if (state.beams[i].life <= 0) state.beams.splice(i, 1);
    }
    for (let i = state.afterimages.length - 1; i >= 0; i--) {
      state.afterimages[i].life -= dt;
      if (state.afterimages[i].life <= 0) state.afterimages.splice(i, 1);
    }
    for (let i = state.fallingSwords.length - 1; i >= 0; i--) {
      state.fallingSwords[i].life -= dt;
      if (state.fallingSwords[i].life <= 0) state.fallingSwords.splice(i, 1);
    }
  }

  function damageEnemiesInRadius(x, y, r, dmg, type, opts) {
    for (let k = state.props.length - 1; k >= 0; k--) {
      if (dist(x, y, state.props[k].x, state.props[k].y) <= r + state.props[k].radius) {
        damageProp(state.props[k], k, dmg);
      }
    }
    const targets = enemyList();
    for (let i = 0; i < targets.length; i++) {
      const e = targets[i];
      if (dist(x, y, e.x, e.y) <= r + e.radius) dealDamage(e, dmg, type, opts);
    }
  }

  function damageEnemiesInCone(x, y, ang, range, halfCone, dmg, type, opts) {
    for (let k = state.props.length - 1; k >= 0; k--) {
      const pr = state.props[k];
      if (dist(x, y, pr.x, pr.y) <= range + pr.radius) {
        const ea = Math.atan2(pr.y - y, pr.x - x);
        let diff = Math.abs(ea - ang);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff <= halfCone) damageProp(pr, k, dmg);
      }
    }
    const targets = enemyList();
    let hits = 0;
    for (let i = 0; i < targets.length; i++) {
      const e = targets[i];
      const d = dist(x, y, e.x, e.y);
      if (d <= range + e.radius) {
        const ea = Math.atan2(e.y - y, e.x - x);
        let diff = Math.abs(ea - ang);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff <= halfCone) {
          dealDamage(e, dmg, type, opts);
          hits++;
        }
      }
    }
    return hits;
  }

  function spawnBurst(x, y, color, count, speed) {
    const n = liteMode ? Math.max(2, Math.ceil(count * 0.35)) : count;
    if (liteMode && state.particles.length >= 60) return;
    for (let i = 0; i < n; i++) {
      if (liteMode && state.particles.length >= 60) break;
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      state.particles.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        r: 2 + Math.random() * 3.5, color,
        life: 0.28 + Math.random() * 0.28, maxLife: 0.56
      });
    }
  }

  function spawnDmgNum(x, y, text, color, big) {
    if (liteMode && !big) return;
    if (state.dmgNums.length > (liteMode ? 24 : 75)) state.dmgNums.shift();
    state.dmgNums.push({
      x, y, text: String(text), color, big: !!big,
      vy: big ? -58 : -42, life: 0.65, maxLife: 0.65
    });
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  // Modal Triggers
  // 战术位权重：某支援干员已经精二（或马上精二）时，把它对应的觉醒藏品权重抬上去。
  // 这样"我要的那个进化"是可追的目标，而不是纯抽卡。
  function relicEvoWeight(relicId) {
    const D = window.ARK.DATA;
    let w = 1;
    if (hasRelic(relicId)) return 1;
    Object.keys(state.supports).forEach((sid) => {
      const sup = D.SUPPORTS[sid];
      if (!sup || sup.evoRelic !== relicId) return;
      const lv = state.supports[sid].level || 1;
      if (lv >= 5) w = Math.max(w, 3.5);
      else if (lv === 4) w = Math.max(w, 2.2);
    });
    return w;
  }

  function pickWeightedRelic(pool) {
    const D = window.ARK.DATA;
    const rarityW = D.RELIC_DRAW_WEIGHT || { N: 1, R: 1, SR: 1, KEY: 0 };
    let total = 0;
    const weights = pool.map((id) => {
      const def = D.RELICS[id];
      const w = (rarityW[(def && def.rarity) || 'R'] || 0) * relicEvoWeight(id);
      total += w;
      return w;
    });
    if (total <= 0) return pool[Math.floor(Math.random() * pool.length)];
    let r = Math.random() * total;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function buildLevelChoices() {
    const D = window.ARK.DATA;
    const maxSup = state.maxSupports || 3;
    const owned = Object.keys(state.supports).length;
    const supportIds = Object.keys(D.SUPPORTS).filter((id) => !(state.noMedic && HEALER_IDS.indexOf(id) !== -1));

    // 支援池：新招募只在编队未满时进池，已持有的只出升级卡
    const supPool = supportIds.filter((id) => {
      const cur = state.supports[id];
      if (!cur) return owned < maxSup;
      return cur.level < 5;
    });
    supPool.sort(() => Math.random() - 0.5);

    // 藏品池：栏位满了也照样进池、照样出卡——选中后弹窗让玩家选「替换已有藏品 / 分解」
    const relicFull = state.relics.length >= relicCap();
    const relicPool = Object.keys(D.RELICS).filter((id) => id !== 'patriot_emblem' && !hasRelic(id));

    const makeSupportChoice = (id) => {
      const def = D.SUPPORTS[id];
      const nextLv = (state.supports[id] ? state.supports[id].level : 0) + 1;
      return {
        kind: 'support', id, nextLv,
        track: 'support',
        slotText: `${owned}/${maxSup}`,
        title: nextLv === 5 ? `${def.name} · 精二质变` : `${def.name} Lv.${nextLv}`,
        subtitle: nextLv === 1 ? `招募支援干员 · ${def.role}` : `升级支援干员 · ${def.role}`,
        desc: def.levels[nextLv - 1],
        color: def.color
      };
    };
    const makeRelicChoice = (rid) => {
      const rdef = D.RELICS[rid];
      return {
        kind: 'relic', id: rid,
        track: 'tactic',
        slotText: `${state.relics.length}/${relicCap()}`,
        title: rdef.name,
        subtitle: `藏品 · ${rdef.rarity}${relicFull ? ' · 栏位已满' : ''}`,
        desc: rdef.desc,
        color: rdef.color
      };
    };

    // 随机轨道：每张候选独立掷骰（支援 ≈47% / 藏品 ≈43% / 后勤 ≈10%），不再固定「2 支援 + 1 藏品」
    const SUP_W = 0.47;
    const RELIC_W = 0.43;
    const filler = [
      { id: 'medkit', title: '战地急救', desc: '立即回复 45% 最大生命值，并获得 12 源石锭。', color: '#4ade80' },
      { id: 'xp', title: '战术经验', desc: '立刻获得 140 点作战记录经验。', color: '#38bdf8' },
      { id: 'ingot', title: '经费补充', desc: '立刻获得 30 源石锭。', color: '#facc15' }
    ];
    let fillIdx = Math.floor(Math.random() * filler.length);
    const choices = [];
    while (choices.length < 3) {
      const canSup = supPool.length > 0;
      const canRel = relicPool.length > 0;
      const roll = Math.random();
      let kind = 'supply';
      if (canSup && canRel) kind = roll < SUP_W ? 'support' : roll < SUP_W + RELIC_W ? 'relic' : 'supply';
      else if (canSup) kind = roll < SUP_W ? 'support' : 'supply';
      else if (canRel) kind = roll < RELIC_W ? 'relic' : 'supply';
      if (kind === 'support') {
        const id = supPool.splice(Math.floor(Math.random() * supPool.length), 1)[0];
        choices.push(makeSupportChoice(id));
      } else if (kind === 'relic') {
        const rid = pickWeightedRelic(relicPool);
        relicPool.splice(relicPool.indexOf(rid), 1);
        choices.push(makeRelicChoice(rid));
      } else {
        const f = filler[fillIdx % filler.length];
        fillIdx++;
        choices.push({
          kind: 'supply', id: f.id, track: 'supply', slotText: '后勤',
          title: f.title, subtitle: '后勤支援', desc: f.desc, color: f.color
        });
      }
    }
    return choices;
  }

  function triggerLevelUp() {
    clearInputState();
    window.ARK.Audio.levelUp();
    state.paused = true;
    const choices = buildLevelChoices();
    state.lastLevelChoices = choices;
    if (uiCallbacks.onLevelUp) uiCallbacks.onLevelUp(choices, state.level, hasRelic('lucky_dice') ? 0 : 6, state.ingots, state.freeRerolls || 0);
    if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
  }

  function rerollLevelUp() {
    if (!state) return null;
    let cost = hasRelic('lucky_dice') ? 0 : 6;
    if (cost > 0 && state.freeRerolls > 0) {
      state.freeRerolls--;
      cost = 0;
    } else if (state.ingots < cost) {
      return null;
    } else {
      state.ingots -= cost;
    }
    const choices = buildLevelChoices();
    state.lastLevelChoices = choices;
    if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
    return { choices, cost: hasRelic('lucky_dice') ? 0 : 6, ingots: state.ingots, freeRerolls: state.freeRerolls || 0 };
  }

  function applyLevelChoice(choice) {
    if (!state) return;
    if (choice.kind === 'support') {
      const beforeTiers = currentBondTiers();
      const cur = state.supports[choice.id];
      if (!cur) state.supports[choice.id] = { level: 1, timer: 0.4, x: state.player.x, y: state.player.y, evolved: false };
      else cur.level = Math.min(5, cur.level + 1);
      if (choice.nextLv === 5) addToast(`【${window.ARK.DATA.SUPPORTS[choice.id].name}】晋升精英二阶！`, '#facc15');
      invalidateBonds();
      syncBondHp();
      announceBondChanges(beforeTiers);
    } else if (choice.kind === 'relic') {
      addRelic(choice.id);
    } else if (choice.id === 'xp') {
      state.xp += 140;
      addToast('获得 140 点战术经验', '#38bdf8');
    } else if (choice.id === 'ingot') {
      state.ingots += 30;
      addToast('获得 30 源石锭', '#facc15');
    } else {
      healPlayer(Math.round(state.player.maxHp * 0.45));
      state.ingots += 12;
    }
    resumeAfterModal();
  }

  function triggerEncounter(preferMapEvent) {
    clearInputState();
    state.paused = true;
    const all = window.ARK.DATA.ENCOUNTERS;
    let pool = all.filter((e) => !state.usedEncounters[e.id] && (e.maps.indexOf(state.mapId) !== -1 || e.maps.indexOf('all') !== -1));
    if (preferMapEvent) {
      const mapOnly = pool.filter((e) => e.maps.indexOf(state.mapId) !== -1);
      if (mapOnly.length > 0) pool = mapOnly;
    }
    if (pool.length === 0) pool = all.filter((e) => e.maps.indexOf('all') !== -1);
    const enc = pool[Math.floor(Math.random() * pool.length)];
    state.usedEncounters[enc.id] = true;
    if (uiCallbacks.onEncounter) uiCallbacks.onEncounter(enc);
    if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
  }

  function applyEncounterChoice(choice) {
    if (!state || !choice) return;
    const ef = choice.effect || {};
    if (ef.relic) addRelic(ef.relic);
    if (ef.ingots) state.ingots += ef.ingots;
    if (ef.healPct) healPlayer(Math.round(state.player.maxHp * ef.healPct));
    if (ef.dmgPctHp) state.player.hp = Math.max(10, Math.round(state.player.hp * (1 - ef.dmgPctHp)));
    if (ef.clearNervous) state.player.nervous = 0;
    if (ef.fullSp) state.player.sp = state.player.spMax;
    resumeAfterModal();
  }

  // 「锈蚀的铁锤」这类商店折扣：价格在进货时就算好，UI 与结算用同一个数
  function shopPrice(def) {
    return Math.max(4, Math.round(def.price * relicMods().shopOff));
  }

  function triggerShop() {
    clearInputState();
    state.paused = true;
    const D = window.ARK.DATA;
    const avail = Object.keys(D.RELICS).filter((id) => id !== 'patriot_emblem' && !hasRelic(id));
    const items = [];
    while (items.length < 4 && avail.length > 0) {
      const rid = pickWeightedRelic(avail);
      items.push(Object.assign({}, D.RELICS[rid], { price: shopPrice(D.RELICS[rid]) }));
      avail.splice(avail.indexOf(rid), 1);
    }
    if (uiCallbacks.onShop) uiCallbacks.onShop(items, state.ingots);
    if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
  }

  function buyShopRecruit() {
    if (!state || state.ingots < 16) return null;
    const D = window.ARK.DATA;
    const ownedCount = Object.keys(state.supports).length;
    const pool = Object.keys(D.SUPPORTS).filter((id) => {
      const cur = state.supports[id];
      if (!cur) return ownedCount < (state.maxSupports || 3);
      return cur.level < 5;
    });
    if (pool.length === 0) return null;
    state.ingots -= 16;
    const sid = pool[Math.floor(Math.random() * pool.length)];
    const beforeTiers = currentBondTiers();
    const cur = state.supports[sid];
    if (!cur) state.supports[sid] = { level: 1, timer: 0.4, x: state.player.x, y: state.player.y, evolved: false };
    else cur.level = Math.min(5, cur.level + 1);
    const lv = state.supports[sid].level;
    addToast(`招募成功：【${D.SUPPORTS[sid].name}】Lv.${lv}`, D.SUPPORTS[sid].color);
    invalidateBonds();
    syncBondHp();
    announceBondChanges(beforeTiers);
    if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
    return { id: sid, name: D.SUPPORTS[sid].name, level: lv };
  }

  function buyShopRelic(id) {
    const def = window.ARK.DATA.RELICS[id];
    if (!def || hasRelic(id)) return false;
    const cost = shopPrice(def);
    if (state.ingots < cost) return false;
    // 藏品栏已满也允许买：付款后进"替换 / 分解"弹窗（分解只返还部分价值，买前请三思）
    state.ingots -= cost;
    addRelic(id);
    if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
    return true;
  }

  function buyShopHeal() {
    if (state.ingots < 10) return false;
    state.ingots -= 10;
    healPlayer(Math.round(state.player.maxHp * 0.5));
    if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
    return true;
  }

  function robKannott(items) {
    state.robbedKannott = true;
    (items || []).slice(0, 2).forEach((it) => addRelic(it.id));
    for (let i = 0; i < 3; i++) spawnEnemy(pickElite(false) || state.map.enemies[state.map.enemies.length - 1], true);
    addToast('你抢劫了诡意行商坎诺特！精英伏击已降临！', '#ef4444');
    resumeAfterModal();
  }

  function openEliteChest() {
    clearInputState();
    window.ARK.Audio.chest();
    state.paused = true;
    const D = window.ARK.DATA;
    const rewards = [];
    let isEvolution = false;
    let tierLabel = '罗德岛精英补给箱';
    let picksNeeded = 0;

    // Check Module Evolution recipes first
    const evos = Object.values(D.EVOLUTIONS || {});
    const readyEvo = evos.find((ev) => {
      const sup = state.supports[ev.supportId];
      return sup && sup.level >= 5 && !sup.evolved && hasRelic(ev.relicId);
    });

    if (readyEvo) {
      isEvolution = true;
      state.hadEvolution = true;
      tierLabel = '★ 模组觉醒进化宝箱 ★';
      state.supports[readyEvo.supportId].evolved = true;
      invalidateBonds();
      syncBondHp();
      const supName = D.SUPPORTS[readyEvo.supportId].name;
      if (uiCallbacks.onEvoCutin) {
        uiCallbacks.onEvoCutin({
          supportId: readyEvo.supportId,
          opName: supName,
          evoName: readyEvo.name,
          desc: readyEvo.desc,
          color: readyEvo.color
        });
      }
      rewards.push({
        type: 'evo',
        id: readyEvo.supportId,
        title: `${supName} · ${readyEvo.name}`,
        desc: readyEvo.desc,
        color: readyEvo.color
      });
    } else {
      const roll = Math.random();
      const lucky = hasRelic('lucky_dice');
      let count = roll < (lucky ? 0.22 : 0.1) ? 5 : roll < (lucky ? 0.62 : 0.35) ? 3 : 1;
      // 「四叶草化石」：掉落藏品时多给一个可选项（单连→三连、三连→五连）
      const extra = relicMods().chestBonus;
      if (extra > 0) count = count >= 5 ? 5 : count === 3 ? 5 : 3;
      // 5-link chest = pick 2 of 5, 3-link chest = pick 1 of 3, single chest grants directly
      picksNeeded = count >= 5 ? 2 : count === 3 ? 1 : 0;
      tierLabel =
        count === 5
          ? '★ 黄金五连超级宝箱 · 五选二 ★'
          : count === 3
          ? '三连战术宝箱 · 三选一'
          : '罗德岛精英补给箱';
      const usedSup = Object.create(null);
      const usedRelic = Object.create(null);
      const relicsFull = state.relics.length >= relicCap();
      for (let i = 0; i < count; i++) {
        const supPool = Object.keys(state.supports).filter((id) => state.supports[id].level < 5 && !usedSup[id]);
        // 藏品栏满时宝箱照样可能开出藏品：领取后会弹"替换 / 分解"选择框
        const relicPool = Object.keys(D.RELICS).filter((id) => id !== 'patriot_emblem' && !hasRelic(id) && !usedRelic[id]);
        if (supPool.length > 0 && Math.random() < (state.relics.length >= relicCap() ? 0.8 : 0.55)) {
          const sid = supPool[Math.floor(Math.random() * supPool.length)];
          usedSup[sid] = true;
          const sd = D.SUPPORTS[sid];
          const lv = state.supports[sid].level;
          rewards.push({
            type: 'support',
            id: sid,
            title: `${sd.name} Lv.${lv} → Lv.${lv + 1}`,
            desc: sd.levels[lv],
            color: sd.color
          });
        } else if (relicPool.length > 0) {
          const rid = pickWeightedRelic(relicPool);
          usedRelic[rid] = true;
          const rd = D.RELICS[rid];
          rewards.push({ type: 'relic', id: rid, title: `藏品 · ${rd.name}`, desc: rd.desc, color: rd.color });
        } else if (relicsFull) {
          // Relic bar is full: the fallback pays out more, and rotates through
          // currency / healing / experience so late chests still offer a real choice
          const slot = i % 3;
          if (slot === 0) rewards.push({ type: 'ingot', amount: 30, title: '+30 源石锭', desc: '藏品栏已满 · 溢出补给转为资金', color: '#facc15' });
          else if (slot === 1) rewards.push({ type: 'heal', pct: 0.3, title: '战地急救', desc: '回复 30% 生命值', color: '#4ade80' });
          else rewards.push({ type: 'xp', amount: 140, title: '+140 战术经验', desc: '直接注入经验值', color: '#38bdf8' });
        } else {
          rewards.push({ type: 'ingot', amount: 15, title: '+15 源石锭', desc: '可用于黑市采购与金酒之杯叠层', color: '#facc15' });
        }
      }
      if (picksNeeded === 0) {
        // Single chest: nothing to choose, hand it over immediately
        rewards[0] = grantChestReward(rewards[0]);
        addToast(`获得【${rewards[0].title}】`, rewards[0].color || '#facc15');
      }
    }

    pendingChest = picksNeeded > 0 ? { rewards, picks: picksNeeded } : null;
    if (uiCallbacks.onChestOpen) uiCallbacks.onChestOpen({ tierLabel, isEvolution, rewards, picks: picksNeeded });
    if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
  }

  function grantChestReward(c) {
    const D = window.ARK.DATA;
    if (!c) return c;
    if (c.type === 'support') {
      const sup = state.supports[c.id];
      if (sup && sup.level < 5) {
        const beforeTiers = currentBondTiers();
        sup.level++;
        invalidateBonds();
        syncBondHp();
        announceBondChanges(beforeTiers);
        const sd = D.SUPPORTS[c.id];
        return Object.assign({}, c, { title: `${sd.name} Lv.${sup.level}`, desc: sd.levels[sup.level - 1] });
      }
      return c;
    }
    if (c.type === 'relic') {
      if (!hasRelic(c.id)) addRelic(c.id);
      return c;
    }
    if (c.type === 'ingot') {
      state.ingots += c.amount || 15;
      return c;
    }
    if (c.type === 'heal') {
      healPlayer(Math.round(state.player.maxHp * (c.pct || 0.3)));
      return c;
    }
    if (c.type === 'xp') {
      state.xp += c.amount || 100;
      return c;
    }
    return c;
  }

  function applyChestPicks(indices) {
    const cands = (pendingChest && pendingChest.rewards) || [];
    const picked = (indices || []).filter((i) => cands[i]);
    pendingChest = null;
    const granted = picked.map((i) => {
      const g = grantChestReward(cands[i]);
      addToast(`获得【${g.title}】`, g.color || '#facc15');
      return g;
    });
    if (granted.length > 0 && uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
    return granted;
  }

  function closeChest() {
    pendingChest = null;
    resumeAfterModal();
  }

  function closeShop() {
    resumeAfterModal();
  }

  function getHudSnapshot() {
    if (!state) return null;
    const p = state.player;
    return {
      fps: Math.round(fpsEma * 10) / 10,
      renderScale: Math.round(currentDpr * 100) / 100,
      renderPixels: canvas ? canvas.width * canvas.height : 0,
      perfCap: fpsCap,
      relicCap: relicCap(),
      mapId: state.mapId,
      mapName: state.map.name,
      phaseIndex: currentPhaseIndex(),
      phaseName: (currentPhase() && currentPhase().name) || '',
      phaseTotal: (state.map.phases && state.map.phases.length) || 0,
      hazardType: state.map.hazardType,
      yanMode: state.yanMode,
      yanTimer: Math.ceil(state.yanTimer),
      diffId: state.diffId || 'cl0',
      diffTag: (state.diffDef && state.diffDef.shortTag) || 'CL0',
      contractWeight: state.contractWeight || 0,
      contractGrade: state.contractGrade ? { tag: state.contractGrade.tag, name: state.contractGrade.name, color: state.contractGrade.color } : null,
      squadId: state.squadId || null,
      squadName: (state.squadDef && state.squadDef.name) || '',
      squadTag: (state.squadDef && state.squadDef.tag) || '',
      contracts: (state.contractDefs || []).map((c) => ({ id: c.id, name: c.name, desc: c.desc, color: c.color })),
      contractOrundum: state.contractOrundum || 1,
      lanes: (state.lanes || [0, 0, 0, 0]).slice(),
      mainLane: state.mainLane || 0,
      laneNames: LANE_NAMES.slice(),
      noMedic: !!state.noMedic,
      challengeMode: state.challengeMode,
      endless: state.endless,
      time: state.time,
      timeToBoss: state.endless ? Math.max(0, Math.ceil(state.endlessBossTimer)) : Math.max(0, Math.ceil(TIMELINE.boss + (state.bossDelay || 0) - state.time)),
      kills: state.kills,
      ingots: state.ingots,
      level: state.level,
      xp: state.xp,
      xpNeed: state.xpNeed,
      leadId: state.leadId,
      leadName: state.leadDef.name,
      skillName: state.leadDef.skillName,
      hp: Math.ceil(p.hp),
      maxHp: p.maxHp,
      shield: Math.ceil(p.shield),
      nervous: Math.round(p.nervous),
      sp: Math.floor(p.sp),
      spMax: p.spMax,
      skillActive: p.skillTimer > 0,
      dashCd: p.dashCd,
      dashMaxCd: getDashMaxCd(),
      inHazardSlow: p.inHazardSlow,
      inHaloBoost: p.inHaloBoost,
      inYanMatch: p.inYanMatch,
      relics: state.relics.slice(),
      supports: Object.keys(state.supports).map((id) => ({ id, level: state.supports[id].level, evolved: !!state.supports[id].evolved })),
      maxSupports: state.maxSupports || 3,
      bonds: getBondInfo().entries,
      bondMods: Object.assign({}, getBondInfo().mods),
      revivesLeft: state.revivesLeft || 0,
      boss: state.boss ? {
        id: state.boss.id, name: state.boss.name, title: state.boss.title,
        hp: Math.max(0, Math.ceil(state.boss.hp)), maxHp: state.boss.maxHp,
        phase: state.boss.phase, color: state.boss.color
      } : null,
      mouseFollow
    };
  }

  // Rendering
  // Bake the readability tint into a copy of the map image once per map, so each frame
  // only needs one full-screen pattern fill instead of an extra translucent overlay.
  function tintedMapCanvas(img) {
    const src = img && img.src;
    if (!src || !img.naturalWidth) return null;
    if (patCache.tintSrc === src && patCache.tintCanvas) return patCache.tintCanvas;
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const tctx = c.getContext('2d');
    if (!tctx) return null;
    tctx.imageSmoothingEnabled = false;
    tctx.drawImage(img, 0, 0);
    tctx.fillStyle = 'rgba(7, 10, 15, 0.14)';
    tctx.fillRect(0, 0, c.width, c.height);
    patCache.tintSrc = src;
    patCache.tintCanvas = c;
    return c;
  }

  function render() {
    if (!state) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const m = state.map;

    const mapImg = window.ARK.Assets.getImage(`map_${state.mapId}`);
    // 地图 PNG 还在加载时不要退到旧像素底图，先铺纯底色，等 onload 再重绘
    const mapPending = window.ARK.Assets.isPending ? window.ARK.Assets.isPending(`map_${state.mapId}`) : false;
    const pxTile = (!mapImg && !mapPending && window.ARK.PixelArt) ? window.ARK.PixelArt.getMapTile(state.mapId) : null;
    const mapSrc = mapImg || pxTile;
    // The generated pixel-art tile is fully opaque and the pattern fill below covers the
    // whole viewport, so the flat background pass is pure waste in that case (it is one
    // full-screen fill every frame). Only fill when something can actually show through.
    if (!mapSrc || mapImg) {
      ctx.fillStyle = m.bg;
      ctx.fillRect(0, 0, w, h);
    }

    const sx = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 1.6 : 0;
    const sy = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 1.6 : 0;
    const ox = Math.round(w / 2 - state.cam.x + sx);
    const oy = Math.round(h / 2 - state.cam.y + sy);

    ctx.save();
    ctx.translate(ox, oy);

    ctx.imageSmoothingEnabled = false;
    if (mapSrc) {
      // Pattern is cached; only re-created when the map or its image source changes.
      // For photo maps the dark tint is baked into the cached tile, so the frame needs
      // a single full-screen fill instead of a fill plus a translucent overlay pass.
      const mapKey = state.mapId + (mapImg ? '|tint:' + mapImg.src : '|px');
      if (patCache.mapKey !== mapKey) {
        let patternSrc = mapSrc;
        if (mapImg) {
          const tile = tintedMapCanvas(mapImg);
          if (tile) patternSrc = tile;
        }
        patCache.map = ctx.createPattern(patternSrc, 'repeat');
        patCache.mapKey = mapKey;
      }
      const pattern = patCache.map;
      if (pattern) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = mapImg ? 0.92 : 1;
        ctx.fillStyle = pattern;
        ctx.fillRect(state.cam.x - w / 2 - 40, state.cam.y - h / 2 - 40, w + 80, h + 80);
        ctx.restore();
      }
    }

    // Infinite seamless tactical grid (subtle overlay)
    const gridStep = 80;
    const startX = Math.floor((state.cam.x - w / 2) / gridStep) * gridStep - gridStep;
    const endX = state.cam.x + w / 2 + gridStep;
    const startY = Math.floor((state.cam.y - h / 2) / gridStep) * gridStep - gridStep;
    const endY = state.cam.y + h / 2 + gridStep;

    ctx.strokeStyle = m.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += gridStep) { ctx.moveTo(x, startY); ctx.lineTo(x, endY); }
    for (let y = startY; y <= endY; y += gridStep) { ctx.moveTo(startX, y); ctx.lineTo(endX, y); }
    ctx.stroke();

    // Macro biome pathways (avenues, causeway, cathedral carpet, courtyard walkways)
    if (window.ARK.PixelArt && window.ARK.PixelArt.drawBiomeMacro) {
      window.ARK.PixelArt.drawBiomeMacro(ctx, state.mapId, state.cam.x, state.cam.y, w, h);
    }

    // Deterministic pixel-art biome landmarks
    if (window.ARK.PixelArt) {
      const chunkSize = 260;
      const cx0 = Math.floor((state.cam.x - w / 2) / chunkSize) - 1;
      const cx1 = Math.floor((state.cam.x + w / 2) / chunkSize) + 1;
      const cy0 = Math.floor((state.cam.y - h / 2) / chunkSize) - 1;
      const cy1 = Math.floor((state.cam.y + h / 2) / chunkSize) + 1;
      for (let cy = cy0; cy <= cy1; cy++) {
        for (let cx = cx0; cx <= cx1; cx++) {
          window.ARK.PixelArt.drawDecorChunk(ctx, state.mapId, cx, cy, chunkSize);
        }
      }
    }

    // Corridor walls for horizontal/vertical infinite maps
    const wallTile = window.ARK.PixelArt ? window.ARK.PixelArt.getWallTile(state.mapId) : null;
    if (wallTile && patCache.wallKey !== state.mapId) {
      patCache.wall = ctx.createPattern(wallTile, 'repeat');
      patCache.wallKey = state.mapId;
    }
    if (m.topology === 'horizontal') {
      const half = m.corridorHalf || 440;
      ctx.fillStyle = wallTile ? (patCache.wall || '#292524') : '#292524';
      ctx.fillRect(startX, -half - 600, endX - startX, 600);
      ctx.fillRect(startX, half, endX - startX, 600);
      ctx.strokeStyle = m.borderColor;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(startX, -half);
      ctx.lineTo(endX, -half);
      ctx.moveTo(startX, half);
      ctx.lineTo(endX, half);
      ctx.stroke();
    } else if (m.topology === 'vertical') {
      const half = m.corridorHalf || 520;
      ctx.fillStyle = wallTile ? (patCache.wall || '#1b1433') : '#1b1433';
      ctx.fillRect(-half - 600, startY, 600, endY - startY);
      ctx.fillRect(half, startY, 600, endY - startY);
      ctx.strokeStyle = m.borderColor;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-half, startY);
      ctx.lineTo(-half, endY);
      ctx.moveTo(half, startY);
      ctx.lineTo(half, endY);
      ctx.stroke();
    }

    renderHazards();
    renderZones();

    // World POIs (Rhodes Island tactical airdrop pod / Wendigo shield emblem beacon)
    state.worldPOIs.forEach((poi) => {
      if (poi.collected) return;
      const pKey = poi.type === 'patriot_emblem' ? 'poi_emblem' : 'poi_drop';
      const pSp = window.ARK.PixelArt ? window.ARK.PixelArt.getSprite(pKey) : null;
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 5);
      const bob = Math.sin(state.time * 4) * 3;
      ctx.save();
      ctx.translate(poi.x, poi.y);
      // Diamond landing pad
      ctx.beginPath();
      ctx.moveTo(0, -28); ctx.lineTo(34, 0); ctx.lineTo(0, 28); ctx.lineTo(-34, 0);
      ctx.closePath();
      ctx.fillStyle = 'rgba(9, 13, 22, 0.72)';
      ctx.fill();
      ctx.strokeStyle = poi.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Expanding diamond pulse
      const sc = 1 + pulse * 0.25;
      ctx.globalAlpha = 0.45 * (1 - pulse * 0.6);
      ctx.beginPath();
      ctx.moveTo(0, -28 * sc); ctx.lineTo(34 * sc, 0); ctx.lineTo(0, 28 * sc); ctx.lineTo(-34 * sc, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha = 1;
      // Vertical beacon light pillar
      const grad = ctx.createLinearGradient(0, -80, 0, 8);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, poi.type === 'patriot_emblem' ? 'rgba(200, 155, 60, 0.34)' : 'rgba(232, 234, 237, 0.22)');
      ctx.fillStyle = grad;
      ctx.fillRect(-14, -80, 28, 88);
      // Pixel sprite
      if (pSp) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(pSp, -20, -24 + bob, 40, 40);
      } else {
        ctx.fillStyle = poi.color;
        ctx.font = '900 16px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(poi.icon, 0, 0);
      }
      // Subtle label pill underneath
      ctx.font = '800 10px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
      ctx.fillRect(-28, 22, 56, 14);
      ctx.fillStyle = poi.color;
      ctx.fillText(poi.label || poi.icon, 0, 32);
      ctx.restore();
    });

    // Destructible Originium supply crates (28x28 crisp pixel art with shadow)
    const crateSp = window.ARK.PixelArt ? window.ARK.PixelArt.getSprite('prop_crate') : null;
    state.props.forEach((pr) => {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 16, 19, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      if (crateSp) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(crateSp, -20, -22, 40, 40);
        if (pr.flash > 0) {
          ctx.fillStyle = `rgba(255,255,255,${Math.min(0.75, pr.flash)})`;
          ctx.fillRect(-17, -17, 34, 30);
        }
      } else {
        ctx.fillStyle = pr.flash > 0 ? '#ffffff' : '#92400e';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.fillRect(-13, -13, 26, 26);
        ctx.strokeRect(-13, -13, 26, 26);
      }
      ctx.restore();
    });

    // Pickups (pixel art)
    for (let i = 0; i < state.pickups.length; i++) {
      const pk = state.pickups[i];
      const spKey = pk.type === 'xp' ? 'pickup_xp' : pk.type === 'ingot' ? 'pickup_ingot' : pk.type === 'magnet' ? 'pickup_magnet' : pk.type === 'nuke' ? 'pickup_nuke' : pk.type === 'chest' ? 'pickup_chest' : 'pickup_med';
      const pSp = window.ARK.PixelArt ? window.ARK.PixelArt.getSprite(spKey) : null;
      if (pSp) {
        ctx.imageSmoothingEnabled = false;
        const sz = pk.type === 'chest' ? 32 : pk.type === 'magnet' || pk.type === 'nuke' ? 26 : pk.type === 'med' ? 22 : 18;
        const bobY = Math.sin(state.time * 6 + i) * 2;
        if (pk.type === 'xp') {
          // 落地感：一枚压在地面的暗影 + 呼吸式青柠光晕，跟"在空中飞的弹幕"彻底二分
          const pulse = 0.55 + 0.45 * Math.sin(state.time * 7 + i * 1.7);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
          ctx.beginPath();
          ctx.ellipse(pk.x, pk.y + 7, 7, 2.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(163, 230, 53, ${0.12 + 0.1 * pulse})`;
          ctx.beginPath();
          ctx.arc(pk.x, pk.y + bobY * 0.3, 12 + pulse * 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.drawImage(pSp, pk.x - sz / 2, pk.y - sz / 2 + bobY, sz, sz);
      } else if (pk.type === 'xp') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(pk.x - 4, pk.y - 4, 8, 8);
      }
    }

    // Slash arcs (tapered glowing crescent wave instead of flat pie wedge)
    for (let i = 0; i < state.slashArcs.length; i++) {
      const sa = state.slashArcs[i];
      const alpha = Math.max(0, sa.life / sa.maxLife);
      const rOut = sa.range;
      const rIn = Math.max(8, sa.range * (0.42 + (1 - alpha) * 0.18));
      const a0 = sa.ang - sa.halfCone;
      const a1 = sa.ang + sa.halfCone;
      ctx.save();
      ctx.beginPath();
      ctx.arc(sa.x, sa.y, rOut, a0, a1);
      ctx.arc(sa.x, sa.y, rIn, a1, a0, true);
      ctx.closePath();
      ctx.globalAlpha = alpha * 0.55;
      ctx.fillStyle = sa.color || '#e0f2fe';
      ctx.fill();
      // Crisp glowing leading edge
      ctx.beginPath();
      ctx.arc(sa.x, sa.y, rOut, a0, a1);
      ctx.globalAlpha = alpha * 0.92;
      ctx.lineWidth = Math.max(2, 5.5 * alpha);
      ctx.strokeStyle = sa.stroke || '#38bdf8';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sa.x, sa.y, rOut - 2, a0 + 0.04, a1 - 0.04);
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();
    }

    // Distinct beams: blazing flame jet, crackling lightning bolt, twin-core laser
    for (let i = 0; i < state.beams.length; i++) {
      const bm = state.beams[i];
      const alpha = Math.max(0, bm.life / bm.maxLife);
      ctx.save();
      if (bm.style === 'flame') {
        const w0 = (bm.width || 18) * (0.7 + alpha * 0.5);
        const dx = bm.x2 - bm.x1;
        const dy = bm.y2 - bm.y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        ctx.lineCap = 'round';
        ctx.globalAlpha = alpha * 0.45;
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = w0 * 1.35;
        ctx.beginPath(); ctx.moveTo(bm.x1, bm.y1); ctx.lineTo(bm.x2, bm.y2); ctx.stroke();
        ctx.globalAlpha = alpha * 0.82;
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = w0 * 0.8;
        ctx.beginPath();
        ctx.moveTo(bm.x1, bm.y1);
        for (let s = 1; s < 5; s++) {
          const t = s / 5;
          const j = (Math.sin(state.time * 42 + s * 2.1 + i) * 6);
          ctx.lineTo(bm.x1 + dx * t + nx * j, bm.y1 + dy * t + ny * j);
        }
        ctx.lineTo(bm.x2, bm.y2);
        ctx.stroke();
        ctx.globalAlpha = alpha * 0.95;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = Math.max(3, w0 * 0.34);
        ctx.beginPath(); ctx.moveTo(bm.x1, bm.y1); ctx.lineTo(bm.x2, bm.y2); ctx.stroke();
      } else if (bm.style === 'lightning') {
        const segs = 5;
        const dx = bm.x2 - bm.x1;
        const dy = bm.y2 - bm.y1;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = bm.color || '#60a5fa';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(bm.x1, bm.y1);
        for (let s = 1; s < segs; s++) {
          const t = s / segs;
          const jitter = Math.sin(state.time * 60 + s * 7.3 + i) * 18;
          ctx.lineTo(bm.x1 + dx * t + jitter, bm.y1 + dy * t);
        }
        ctx.lineTo(bm.x2, bm.y2);
        ctx.stroke();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath(); ctx.arc(bm.x2, bm.y2, 8 * alpha, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = bm.color;
        ctx.lineWidth = 6 * alpha + 1;
        ctx.beginPath(); ctx.moveTo(bm.x1, bm.y1); ctx.lineTo(bm.x2, bm.y2); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = bm.color;
        ctx.beginPath(); ctx.arc(bm.x2, bm.y2, 7 * alpha, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(bm.x2, bm.y2, 3 * alpha, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Texas falling light-swords (blade + crossguard + hilt + ground ring)
    for (let i = 0; i < state.fallingSwords.length; i++) {
      const fs = state.fallingSwords[i];
      const r = Math.max(0, fs.life / fs.maxLife);
      ctx.save();
      ctx.globalAlpha = Math.min(1, r * 1.35);
      const tipY = fs.y - 95 * r;
      // Ground impact glow ring
      ctx.strokeStyle = 'rgba(165, 180, 252, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(fs.x, fs.y + 4, 16 * (1.2 - r * 0.6), 6 * (1.2 - r * 0.6), 0, 0, Math.PI * 2);
      ctx.stroke();
      // Tapered sword blade
      ctx.fillStyle = '#e0e7ff';
      ctx.beginPath();
      ctx.moveTo(fs.x, tipY + 12);
      ctx.lineTo(fs.x - 4, tipY - 24);
      ctx.lineTo(fs.x + 4, tipY - 24);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Crossguard & hilt
      ctx.fillStyle = '#facc15';
      ctx.fillRect(fs.x - 9, tipY - 26, 18, 3.5);
      ctx.fillStyle = '#312e81';
      ctx.fillRect(fs.x - 2, tipY - 36, 4, 10);
      ctx.restore();
    }

    // Enemies
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      window.ARK.Assets.drawEntitySprite(ctx, `enemy_${e.id}`, e.x, e.y, e.radius, {
        borderColor: e.isElite ? '#facc15' : e.silenceTimer > 0 ? '#cbd5e1' : e.color,
        fillColor: e.isElite ? '#422006' : '#1e293b',
        icon: e.icon,
        flash: e.flash,
        bob: Math.sin(state.time * 9 + i) * 2
      });
      if (e.hp < e.maxHp) {
        const bw = e.radius * 1.9;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(e.x - bw / 2, e.y - e.radius - 9, bw, 4);
        ctx.fillStyle = e.isElite ? '#facc15' : '#ef4444';
        ctx.fillRect(e.x - bw / 2, e.y - e.radius - 9, bw * Math.max(0, e.hp / e.maxHp), 4);
      }
    }

    // Boss
    if (state.boss && state.boss.hp > 0) {
      const b = state.boss;
      ctx.save();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 14 + Math.sin(state.time * 6) * 4, 0, Math.PI * 2);
      ctx.strokeStyle = b.phase === 2 ? 'rgba(239,68,68,0.65)' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      window.ARK.Assets.drawEntitySprite(ctx, `boss_${b.id}`, b.x, b.y, b.radius, {
        borderColor: b.phase === 2 ? '#ef4444' : b.color,
        fillColor: '#0f172a',
        icon: b.icon,
        isBoss: true,
        flash: b.flash,
        bob: Math.sin(state.time * 6) * 3
      });
    }

    // Dash afterimages
    for (let i = 0; i < state.afterimages.length; i++) {
      const af = state.afterimages[i];
      ctx.save();
      ctx.globalAlpha = (af.life / af.maxLife) * 0.45;
      ctx.fillStyle = af.color;
      ctx.beginPath();
      ctx.arc(af.x, af.y, af.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Visible support squad formation
    Object.keys(state.supports).forEach((id) => {
      const sup = state.supports[id];
      const def = window.ARK.DATA.SUPPORTS[id];
      if (!def || sup.x == null) return;
      // 玛恩纳的充能环不再画在头顶：他的节奏是"蓄满一刀"，
      // 常驻的冷却圆环只会让人误以为是普攻 CD，故不显示。
      const key = window.ARK.Assets.getImage(`op_${id}_sprite`) ? `op_${id}_sprite` : `op_${id}_avatar`;
      window.ARK.Assets.drawEntitySprite(ctx, key, sup.x, sup.y, 12, {
        borderColor: sup.evolved ? '#00d8ff' : sup.level >= 5 ? '#facc15' : def.color,
        fillColor: '#0f172a',
        icon: def.icon
      });
    });

    // Kal'tsit Mon3tr entity
    if (state.mon3tr) {
      window.ARK.Assets.drawEntitySprite(ctx, 'enemy_mon3tr', state.mon3tr.x, state.mon3tr.y, 17, {
        borderColor: '#10b981',
        fillColor: '#064e3b',
        icon: 'M3'
      });
    }

    // Wis'adel Revenant Shadow hovering artillery drones
    state.turrets.forEach((tr) => {
      const tx = state.player.x + tr.ox;
      const ty = state.player.y + tr.oy + Math.sin(state.time * 5 + tr.ox) * 3;
      ctx.save();
      ctx.translate(tx, ty);
      // Outer diamond wings
      ctx.fillStyle = '#4c0519';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(18, -3);
      ctx.lineTo(12, 6);
      ctx.lineTo(0, 14);
      ctx.lineTo(-12, 6);
      ctx.lineTo(-18, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing eye core
      ctx.fillStyle = '#e11d48';
      ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // Hoshiguma orbiting triangular Hannya shields
    if (state.supports.hoshiguma) {
      const sup = state.supports.hoshiguma;
      const lv = sup.level;
      const count = sup.evolved ? 6 : lv === 1 ? 2 : lv === 2 ? 3 : 4;
      const orbitR = sup.evolved ? 102 : lv >= 3 ? 86 : 74;
      const speed = sup.evolved ? 6.8 : lv === 1 ? 2.8 : lv === 2 ? 3.8 : 5.4;
      const sz = sup.evolved ? 20 : 16;
      for (let i = 0; i < count; i++) {
        const a = state.time * speed + (i * Math.PI * 2) / count;
        const sx2 = state.player.x + Math.cos(a) * orbitR;
        const sy2 = state.player.y + Math.sin(a) * orbitR;
        ctx.save();
        ctx.translate(sx2, sy2);
        ctx.rotate(a + Math.PI / 2);
        // Triangular Hannya shield
        ctx.beginPath();
        ctx.moveTo(0, -sz * 0.95);
        ctx.lineTo(sz * 0.95, sz * 0.72);
        ctx.lineTo(-sz * 0.95, sz * 0.72);
        ctx.closePath();
        ctx.fillStyle = sup.evolved ? '#082f49' : '#052e16';
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = sup.evolved ? '#38bdf8' : lv >= 3 ? '#facc15' : '#22c55e';
        ctx.stroke();
        // Glowing center emblem
        ctx.fillStyle = sup.evolved ? '#fef08a' : '#4ade80';
        ctx.beginPath();
        ctx.arc(0, sz * 0.12, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Player lead operator
    const p = state.player;
    if (p.skillTimer > 0) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 12 + Math.sin(state.time * 12) * 3, 0, Math.PI * 2);
      ctx.strokeStyle = state.leadDef.color;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    window.ARK.Assets.drawEntitySprite(ctx, `op_${state.leadId}_sprite`, p.x, p.y, p.radius, {
      borderColor: p.stunTimer > 0 ? '#a855f7' : state.leadDef.color,
      fillColor: '#0f172a',
      icon: state.leadDef.icon,
      flash: p.flash,
      bob: state.playerMoving ? Math.sin(state.time * 14) * 2.5 : Math.sin(state.time * 4) * 1
    });

    // 主控干员头顶常驻绿色血条（黑边 + 暗绿底槽 + 亮绿血量，护盾存在时上方叠青色护盾条）
    {
      const hpRatio = Math.max(0, Math.min(1, p.hp / p.maxHp));
      const barW = Math.max(44, p.radius * 2.6);
      const barH = 5;
      const barX = p.x - barW / 2;
      const barY = p.y - p.radius - 26;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(barX - 1.5, barY - 1.5, barW + 3, barH + 3);
      ctx.fillStyle = '#14532d';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(barX, barY, barW * hpRatio, barH);
      ctx.fillStyle = 'rgba(134,239,172,0.85)';
      ctx.fillRect(barX, barY, barW * hpRatio, 1.5);
      if (p.shield > 0) {
        const shRatio = Math.max(0, Math.min(1, p.shield / p.maxHp));
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(barX, barY - 3.5, barW * shRatio, 2.5);
      }
      ctx.strokeStyle = 'rgba(240,253,244,0.8)';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX - 0.5, barY - 0.5, barW + 1, barH + 1);
      ctx.restore();
    }

    if (p.shield > 0) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 8, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(56,189,248,0.85)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Player projectiles (distinct silhouettes per weapon type)
    for (let i = 0; i < state.playerProjs.length; i++) {
      const pr = state.playerProjs[i];
      const ang = Math.atan2(pr.vy, pr.vx);
      ctx.save();
      ctx.translate(pr.x, pr.y);
      if (pr.shape === 'crescent') {
        ctx.rotate(ang);
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(0, 0, pr.r + 2, -1.2, 1.2);
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = 7;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(0, 0, pr.r, -1.1, 1.1);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      } else if (pr.shape === 'bolt') {
        ctx.rotate(ang);
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.moveTo(pr.r * 2.1, 0);
        ctx.lineTo(-pr.r * 1.4, -pr.r * 0.65);
        ctx.lineTo(-pr.r * 0.6, 0);
        ctx.lineTo(-pr.r * 1.4, pr.r * 0.65);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-pr.r * 0.6, -1.2, pr.r * 2.0, 2.4);
      } else if (pr.shape === 'needle') {
        ctx.rotate(ang);
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.moveTo(pr.r * 2.5, 0);
        ctx.lineTo(0, -pr.r * 0.55);
        ctx.lineTo(-pr.r * 2.0, 0);
        ctx.lineTo(0, pr.r * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ecfeff';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (pr.shape === 'grenade') {
        ctx.rotate(state.time * 8 + i);
        ctx.fillStyle = '#1c1917';
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = 2.2;
        const gs = pr.r * 1.05;
        ctx.beginPath();
        ctx.moveTo(0, -gs); ctx.lineTo(gs, 0); ctx.lineTo(0, gs); ctx.lineTo(-gs, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pr.color;
        ctx.beginPath(); ctx.arc(0, 0, pr.r * 0.42, 0, Math.PI * 2); ctx.fill();
      } else if (pr.shape === 'orb') {
        ctx.strokeStyle = pr.color;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, pr.r * 1.35, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.rotate(state.time * 6 + i);
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.moveTo(0, -pr.r); ctx.lineTo(pr.r * 0.85, 0); ctx.lineTo(0, pr.r); ctx.lineTo(-pr.r * 0.85, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, pr.r * 0.35, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = pr.color;
        ctx.beginPath(); ctx.arc(0, 0, pr.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 敌方弹幕：冷色自旋六角晶体 + 后拖残影，与地面经验结晶（青柠菱形 + 地面光斑）刻意拉开
    for (let i = 0; i < state.enemyProjs.length; i++) {
      const ep = state.enemyProjs[i];
      const ang = Math.atan2(ep.vy || 0, ep.vx || 1);
      const r = ep.r;
      const spin = state.time * 9 + i * 1.7;
      ctx.save();
      ctx.translate(ep.x, ep.y);
      ctx.rotate(ang);
      // 飞行尾焰：沿反方向的三层渐隐椭圆，静止的目标不会带尾巴
      for (let k = 1; k <= 3; k++) {
        ctx.globalAlpha = 0.32 / k;
        ctx.fillStyle = ep.color;
        ctx.beginPath();
        ctx.ellipse(-r * (0.8 + k * 1.15), 0, r * (1.05 - k * 0.18), r * (0.6 - k * 0.1), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.rotate(spin);
      // 暗底六角晶体外壳
      ctx.beginPath();
      for (let s = 0; s < 6; s++) {
        const aa = (Math.PI * 2 * s) / 6;
        const rr = r * 1.5;
        if (s === 0) ctx.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
        else ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(9, 13, 20, 0.9)';
      ctx.fill();
      ctx.strokeStyle = ep.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      // 晶体内核 + 高光点
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = ep.color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      // 自转高光弧：一眼看出"这东西在飞"
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.16, spin * 0.6, spin * 0.6 + 1.9);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Damage numbers (font is set only when the size tier changes; shadow pass skipped in lite mode)
    ctx.textAlign = 'center';
    const DN_FONT_SMALL = '700 13px "Microsoft YaHei", sans-serif';
    const DN_FONT_BIG = '900 18px "Microsoft YaHei", sans-serif';
    let lastFont = '';
    for (let i = 0; i < state.dmgNums.length; i++) {
      const dn = state.dmgNums[i];
      ctx.globalAlpha = Math.max(0, dn.life / dn.maxLife);
      const font = dn.big ? DN_FONT_BIG : DN_FONT_SMALL;
      if (font !== lastFont) {
        ctx.font = font;
        lastFont = font;
      }
      if (!liteMode) {
        ctx.fillStyle = '#000';
        ctx.fillText(dn.text, dn.x + 1, dn.y + 1);
      }
      ctx.fillStyle = dn.color;
      ctx.fillText(dn.text, dn.x, dn.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // Screen-space biome ambient particles
    renderAmbients();

    // Screen flash on tactical nuke
    if (state.screenFlash > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 250, 220, ${state.screenFlash * 0.7})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Low-HP crimson warning vignette (<28% HP) - gradient cached, only alpha animates
    if (state.player && state.player.hp / state.player.maxHp < 0.28) {
      if (!vignetteCache || vignetteCache.w !== w || vignetteCache.h !== h) {
        const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.66);
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(1, 'rgba(184, 58, 52, 1)');
        vignetteCache = { w, h, grad: vg };
      }
      const pulse = 0.26 + Math.sin(state.time * 7) * 0.14;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = vignetteCache.grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Off-screen directional arrows for POIs, Chests & Boss
    renderEdgeArrows(w, h);

    // PRTS Tactical Minimap (player-centered)
    renderMinimap(w);

    // PRTS target reticle when using hold-to-follow mobile control
    if (touchCtrlMode === 'follow' && touchFollow.active) {
      ctx.save();
      ctx.translate(touchFollow.screenX, touchFollow.screenY);
      ctx.strokeStyle = 'rgba(232, 234, 237, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#c89b3c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-20, 0); ctx.lineTo(-9, 0);
      ctx.moveTo(9, 0); ctx.lineTo(20, 0);
      ctx.moveTo(0, -20); ctx.lineTo(0, -9);
      ctx.moveTo(0, 9); ctx.lineTo(0, 20);
      ctx.stroke();
      ctx.fillStyle = '#e8eaed';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function renderEdgeArrows(viewW, viewH) {
    const targets = [];
    state.worldPOIs.forEach((poi) => {
      if (!poi.collected) targets.push({ x: poi.x, y: poi.y, color: poi.color, label: poi.label });
    });
    state.pickups.forEach((pk) => {
      if (pk.type === 'chest') targets.push({ x: pk.x, y: pk.y, color: '#facc15', label: '宝箱' });
    });
    if (state.boss && state.boss.hp > 0) {
      targets.push({ x: state.boss.x, y: state.boss.y, color: '#ef4444', label: state.boss.name });
    }

    const pad = 44;
    targets.forEach((t) => {
      const sx = viewW / 2 + (t.x - state.cam.x);
      const sy = viewH / 2 + (t.y - state.cam.y);
      if (sx > 24 && sx < viewW - 24 && sy > 24 && sy < viewH - 24) return;
      const dx = sx - viewW / 2;
      const dy = sy - viewH / 2;
      const ang = Math.atan2(dy, dx);
      const rx = (viewW / 2 - pad) / (Math.abs(Math.cos(ang)) || 0.001);
      const ry = (viewH / 2 - pad) / (Math.abs(Math.sin(ang)) || 0.001);
      const r = Math.min(rx, ry);
      const ax = viewW / 2 + Math.cos(ang) * r;
      const ay = viewH / 2 + Math.sin(ang) * r;
      const meters = Math.round(dist(state.player.x, state.player.y, t.x, t.y) / 30);

      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, -8);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.font = '800 10px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText(`${t.label} ${meters}m`, ax + 1, ay + 19);
      ctx.fillStyle = t.color;
      ctx.fillText(`${t.label} ${meters}m`, ax, ay + 18);
      ctx.restore();
    });
  }

  function renderAmbients() {
    const type = state.map.hazardType;
    const col = type === 'frost' ? '#e0f2fe' : type === 'nethersea' ? '#c084fc' : type === 'halo' ? '#fef08a' : '#6ee7b7';
    ctx.save();
    ctx.fillStyle = col;
    for (let i = 0; i < state.ambients.length; i++) {
      const a = state.ambients[i];
      ctx.globalAlpha = a.alpha * 0.45;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderMinimap(viewW) {
    const viewH = window.innerHeight;
    const isShort = viewH < 520;
    const size = isShort ? 82 : viewW < 640 ? 86 : 128;
    const mx = viewW - size - 12;
    const my = isShort ? 44 : 48;
    const cx = mx + size / 2;
    const cy = my + size / 2;
    const radarRange = 1600;
    const scale = (size / 2) / radarRange;

    ctx.save();
    ctx.beginPath();
    ctx.rect(mx, my, size, size);
    ctx.fillStyle = 'rgba(18, 20, 22, 0.84)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 234, 237, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.clip();

    // Corridor walls on minimap
    const m = state.map;
    if (m.topology === 'horizontal') {
      const half = m.corridorHalf || 440;
      const topY = cy + (-half - state.player.y) * scale;
      const botY = cy + (half - state.player.y) * scale;
      ctx.strokeStyle = m.borderColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx, topY); ctx.lineTo(mx + size, topY);
      ctx.moveTo(mx, botY); ctx.lineTo(mx + size, botY);
      ctx.stroke();
    } else if (m.topology === 'vertical') {
      const half = m.corridorHalf || 520;
      const leftX = cx + (-half - state.player.x) * scale;
      const rightX = cx + (half - state.player.x) * scale;
      ctx.strokeStyle = m.borderColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(leftX, my); ctx.lineTo(leftX, my + size);
      ctx.moveTo(rightX, my); ctx.lineTo(rightX, my + size);
      ctx.stroke();
    }

    // Hazards
    state.hazards.forEach((h) => {
      ctx.fillStyle = h.type === 'frost' ? 'rgba(56,189,248,0.28)' : h.type === 'nethersea' ? 'rgba(168,85,247,0.34)' : h.type === 'halo' ? 'rgba(250,204,21,0.28)' : h.mode === 'bright' ? 'rgba(16,185,129,0.28)' : 'rgba(239,68,68,0.28)';
      ctx.beginPath();
      ctx.arc(cx + (h.x - state.player.x) * scale, cy + (h.y - state.player.y) * scale, Math.max(2.5, h.r * scale), 0, Math.PI * 2);
      ctx.fill();
    });

    // POIs
    state.worldPOIs.forEach((poi) => {
      if (poi.collected) return;
      ctx.fillStyle = poi.color;
      ctx.beginPath();
      ctx.arc(cx + (poi.x - state.player.x) * scale, cy + (poi.y - state.player.y) * scale, 3.6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Chests
    state.pickups.forEach((pk) => {
      if (pk.type !== 'chest') return;
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx + (pk.x - state.player.x) * scale - 2.5, cy + (pk.y - state.player.y) * scale - 2.5, 5, 5);
    });

    // Elite enemies
    state.enemies.forEach((e) => {
      if (!e.isElite) return;
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(cx + (e.x - state.player.x) * scale - 2, cy + (e.y - state.player.y) * scale - 2, 4, 4);
    });

    // Boss
    if (state.boss && state.boss.hp > 0) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(cx + (state.boss.x - state.player.x) * scale, cy + (state.boss.y - state.player.y) * scale, 4 + Math.sin(state.time * 8) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player at center
    ctx.fillStyle = '#e8eaed';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // 四路压力条：贴雷达四条边，长度=该方向在场敌数；主攻方向用橙色高亮。
    const lanes = state.lanes || [0, 0, 0, 0];
    const laneCap = 34;
    for (let i = 0; i < 4; i++) {
      const ratio = Math.max(0, Math.min(1, lanes[i] / laneCap));
      const isMain = state.mainLane === i;
      ctx.fillStyle = isMain ? 'rgba(249,115,22,0.95)' : 'rgba(232,234,237,0.45)';
      const len = 4 + ratio * (size * 0.42);
      if (i === 0) ctx.fillRect(mx, cy - 1.5, len, 3);
      else if (i === 1) ctx.fillRect(cx - 1.5, my + size - len, 3, len);
      else if (i === 2) ctx.fillRect(mx + size - len, cy - 1.5, len, 3);
      else ctx.fillRect(cx - 1.5, my, 3, len);
      if (isMain) {
        // 主攻方向的三角指示，跟着雷达一起转眼里能看到"这波从哪来"
        ctx.fillStyle = 'rgba(249,115,22,0.95)';
        const ang = LANE_CENTERS[i];
        const tx = cx + Math.cos(ang) * (size * 0.5 - 7);
        const ty = cy + Math.sin(ang) * (size * 0.5 - 7);
        ctx.beginPath();
        ctx.moveTo(tx + Math.cos(ang) * 4, ty + Math.sin(ang) * 4);
        ctx.lineTo(tx + Math.cos(ang + 2.4) * 5, ty + Math.sin(ang + 2.4) * 5);
        ctx.lineTo(tx + Math.cos(ang - 2.4) * 5, ty + Math.sin(ang - 2.4) * 5);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.fillStyle = '#c89b3c';
    ctx.font = '700 9px "Consolas", monospace';
    ctx.fillText('PRTS RADAR', mx + 6, my + 12);
    ctx.restore();
  }

  function renderHazards() {
    const PA = window.ARK.PixelArt;
    const frostSp = PA ? PA.getSprite('hazard_frost_crystal') : null;
    const pylonSp = PA ? PA.getSprite('hazard_gelato_pylon') : null;
    const reefSp = PA ? PA.getSprite('hazard_nethersea_node') : null;
    for (let i = 0; i < state.hazards.length; i++) {
      const h = state.hazards[i];
      const pulse = 0.85 + Math.sin(h.pulse) * 0.15;
      ctx.save();
      ctx.translate(h.x, h.y);
      const hazAlpha = h.alpha == null ? 1 : h.alpha;
      if (hazAlpha <= 0.01) { ctx.restore(); continue; }
      ctx.globalAlpha = hazAlpha;

      if (h.type === 'frost') {
        // Authentic Arknights clustered square tactical frost-tile patch (NOT a circle!)
        const s = Math.round(h.r * 0.78);
        const tab = Math.round(s * 0.42);
        const tabW = Math.round(s * 0.54);
        ctx.beginPath();
        // Stepped cross-like square tile cluster silhouette
        ctx.moveTo(-tabW, -s - tab * 0.38);
        ctx.lineTo(tabW, -s - tab * 0.38);
        ctx.lineTo(tabW, -s);
        ctx.lineTo(s, -s);
        ctx.lineTo(s, -tabW);
        ctx.lineTo(s + tab * 0.38, -tabW);
        ctx.lineTo(s + tab * 0.38, tabW);
        ctx.lineTo(s, tabW);
        ctx.lineTo(s, s);
        ctx.lineTo(tabW, s);
        ctx.lineTo(tabW, s + tab * 0.38);
        ctx.lineTo(-tabW, s + tab * 0.38);
        ctx.lineTo(-tabW, s);
        ctx.lineTo(-s, s);
        ctx.lineTo(-s, tabW);
        ctx.lineTo(-s - tab * 0.38, tabW);
        ctx.lineTo(-s - tab * 0.38, -tabW);
        ctx.lineTo(-s, -tabW);
        ctx.lineTo(-s, -s);
        ctx.lineTo(-tabW, -s);
        ctx.closePath();
        ctx.fillStyle = 'rgba(203, 229, 245, 0.24)';
        ctx.fill();
        ctx.strokeStyle = `rgba(224, 242, 254, ${0.78 * pulse})`;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Crisp inner 2x2 tactical tile grid seams
        ctx.strokeStyle = `rgba(224, 242, 254, ${0.28 * pulse})`;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-s + 4, -s + 4, (s - 4) * 2, (s - 4) * 2);
        ctx.beginPath();
        ctx.moveTo(-s + 4, 0); ctx.lineTo(s - 4, 0);
        ctx.moveTo(0, -s + 4); ctx.lineTo(0, s - 4);
        ctx.stroke();

        // 4 corner jagged ice-spike shards
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        for (let k = 0; k < 4; k++) {
          const cx = corners[k][0] * (s - 6);
          const cy = corners[k][1] * (s - 6);
          ctx.beginPath();
          ctx.moveTo(cx, cy - 11);
          ctx.lineTo(cx + 6, cy + 2);
          ctx.lineTo(cx, cy + 6);
          ctx.lineTo(cx - 6, cy + 2);
          ctx.closePath();
          ctx.fillStyle = k % 2 === 0 ? '#bae6fd' : '#38bdf8';
          ctx.fill();
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Subtle rising snow-mist pixels
        ctx.fillStyle = `rgba(240, 249, 255, ${0.6 * pulse})`;
        for (let k = 0; k < 4; k++) {
          const drift = (state.time * 16 + k * 17 + i * 9) % (s * 1.2);
          const mx = (k - 1.5) * (s * 0.48) + Math.sin(state.time * 2 + k) * 4;
          const my = s * 0.5 - drift;
          ctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
        }

        // Dark Originium ground crack base + prominent 48x48 ice crystal monolith
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-18, 8); ctx.lineTo(-4, 2); ctx.lineTo(14, 10);
        ctx.moveTo(0, -6); ctx.lineTo(6, 4); ctx.lineTo(-8, 12);
        ctx.stroke();
        if (frostSp) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(frostSp, -24, -30, 48, 48);
        }
      } else if (h.type === 'nethersea') {
        // Tile-hugging jagged Nethersea Brand reef cluster (stepped obsidian tiles + tendrils)
        const s = Math.round(h.r * 0.74);
        const arm = Math.round(s * 0.48);
        ctx.fillStyle = 'rgba(30, 16, 51, 0.72)';
        ctx.strokeStyle = `rgba(192, 132, 252, ${0.62 * pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-arm, -s - 10); ctx.lineTo(arm, -s - 10);
        ctx.lineTo(arm, -arm); ctx.lineTo(s + 10, -arm);
        ctx.lineTo(s + 10, arm); ctx.lineTo(arm, arm);
        ctx.lineTo(arm, s + 10); ctx.lineTo(-arm, s + 10);
        ctx.lineTo(-arm, arm); ctx.lineTo(-s - 10, arm);
        ctx.lineTo(-s - 10, -arm); ctx.lineTo(-arm, -arm);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Dark violet inner reef slab
        ctx.fillStyle = 'rgba(59, 7, 100, 0.65)';
        ctx.fillRect(-s * 0.76, -s * 0.76, s * 1.52, s * 1.52);

        // Asymmetric serrated creeping tendrils radiating from tile edges
        ctx.strokeStyle = `rgba(34, 211, 238, ${0.5 * pulse})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3 + (i % 3) * 0.28;
          const sway = Math.sin(state.time * 2.2 + k + i) * 4;
          const midR = s * 0.52;
          const endR = s * 0.96 + (k % 2 === 0 ? 10 : 2);
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a + 0.14) * midR + sway * 0.4, Math.sin(a + 0.14) * midR);
          ctx.lineTo(Math.cos(a - 0.08) * endR + sway, Math.sin(a - 0.08) * endR);
        }
        ctx.stroke();

        // Sharp violet spore diamond pips at outer tips
        ctx.fillStyle = `rgba(103, 232, 249, ${0.72 * pulse})`;
        for (let k = 0; k < 4; k++) {
          const a = k * (Math.PI / 2) + Math.PI / 4;
          const px = Math.cos(a) * (s * 0.62);
          const py = Math.sin(a) * (s * 0.62);
          ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
        }

        if (reefSp) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(reefSp, -20, -24, 40, 40);
        }
      } else if (h.type === 'halo') {
        // Square Laterano cathedral stone plaza dais (NO circle!)
        const s = Math.round(h.r * 0.78);
        const ch = 14;
        ctx.beginPath();
        ctx.moveTo(-s + ch, -s); ctx.lineTo(s - ch, -s); ctx.lineTo(s, -s + ch);
        ctx.lineTo(s, s - ch); ctx.lineTo(s - ch, s); ctx.lineTo(-s + ch, s);
        ctx.lineTo(-s, s - ch); ctx.lineTo(-s, -s + ch);
        ctx.closePath();
        ctx.fillStyle = 'rgba(245, 245, 244, 0.16)';
        ctx.fill();
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.78 * pulse})`;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Inner gold-inlaid geometric cross floor lines
        const si = s - 10;
        ctx.strokeStyle = `rgba(254, 240, 138, ${0.42 * pulse})`;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-si, -si, si * 2, si * 2);
        ctx.beginPath();
        ctx.moveTo(-si, 0); ctx.lineTo(si, 0);
        ctx.moveTo(0, -si); ctx.lineTo(0, si);
        ctx.moveTo(-si * 0.52, -si * 0.52); ctx.lineTo(si * 0.52, si * 0.52);
        ctx.moveTo(si * 0.52, -si * 0.52); ctx.lineTo(-si * 0.52, si * 0.52);
        ctx.stroke();

        // 4 corner brass bollards
        const bCorners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        for (let k = 0; k < 4; k++) {
          const bx = bCorners[k][0] * (s - 10);
          const by = bCorners[k][1] * (s - 10);
          ctx.fillStyle = '#44403c';
          ctx.fillRect(bx - 5, by - 5, 10, 10);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(bx - 3, by - 3, 6, 6);
        }

        if (pylonSp) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(pylonSp, -22, -30, 44, 44);
        }
      } else if (h.type === 'ink') {
        // Authentic Who is Real square courtyard ink-seal tile with corner fretwork (回纹)
        const isBright = h.mode === 'bright';
        const match = h.mode === state.yanMode;
        const s = Math.round(h.r * 0.84);
        const ch = 12;
        ctx.beginPath();
        ctx.moveTo(-s + ch, -s); ctx.lineTo(s - ch, -s); ctx.lineTo(s, -s + ch);
        ctx.lineTo(s, s - ch); ctx.lineTo(s - ch, s); ctx.lineTo(-s + ch, s);
        ctx.lineTo(-s, s - ch); ctx.lineTo(-s, -s + ch);
        ctx.closePath();
        ctx.fillStyle = isBright ? `rgba(236, 253, 245, ${match ? 0.22 : 0.08})` : `rgba(28, 25, 23, ${match ? 0.56 : 0.34})`;
        ctx.fill();
        ctx.strokeStyle = isBright ? '#10b981' : '#ef4444';
        ctx.lineWidth = match ? 3.2 : 1.8;
        ctx.stroke();

        // Inner lattice border
        const si = s - 10;
        ctx.strokeStyle = isBright ? 'rgba(110, 231, 183, 0.5)' : 'rgba(252, 165, 165, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(-si, -si, si * 2, si * 2);

        // Traditional corner fretwork (回纹) brackets
        const fCol = isBright ? '#6ee7b7' : '#f87171';
        ctx.strokeStyle = fCol;
        ctx.lineWidth = 2;
        const fc = 12;
        const fCorners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        for (let k = 0; k < 4; k++) {
          const sx = fCorners[k][0];
          const sy = fCorners[k][1];
          const ox = sx * si;
          const oy = sy * si;
          ctx.beginPath();
          ctx.moveTo(ox, oy - sy * fc);
          ctx.lineTo(ox - sx * fc, oy - sy * fc);
          ctx.lineTo(ox - sx * fc, oy);
          ctx.lineTo(ox - sx * (fc * 0.45), oy);
          ctx.lineTo(ox - sx * (fc * 0.45), oy - sy * (fc * 0.45));
          ctx.stroke();
        }

        // Center seal cartouche
        ctx.fillStyle = isBright ? 'rgba(6, 78, 59, 0.9)' : 'rgba(127, 29, 29, 0.9)';
        ctx.fillRect(-20, -20, 40, 40);
        ctx.strokeStyle = isBright ? '#34d399' : '#f87171';
        ctx.lineWidth = 2;
        ctx.strokeRect(-20, -20, 40, 40);
        ctx.strokeStyle = isBright ? 'rgba(209, 250, 229, 0.5)' : 'rgba(254, 202, 202, 0.5)';
        ctx.lineWidth = 1;
        ctx.strokeRect(-16, -16, 32, 32);
        ctx.fillStyle = isBright ? '#a7f3d0' : '#fecaca';
        ctx.font = '900 21px "Microsoft YaHei", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isBright ? '明' : '晦', 0, 1);
      }
      ctx.restore();
    }
  }

  function renderZones() {
    for (let i = 0; i < state.zones.length; i++) {
      const z = state.zones[i];
      const ratio = Math.max(0, z.life / z.maxLife);
      ctx.save();
      ctx.translate(z.x, z.y);

      if (z.type === 'water_pool') {
        ctx.fillStyle = `rgba(14, 165, 233, ${0.22 * ratio})`;
        ctx.beginPath(); ctx.arc(0, 0, z.r, 0, Math.PI * 2); ctx.fill();
        ctx.setLineDash([8, 6]);
        ctx.strokeStyle = `rgba(125, 211, 252, ${0.65 * ratio})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, z.r, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        // Animated inner ripples
        const rp = (state.time * 0.9 + i * 0.3) % 1;
        ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - rp) * 0.45 * ratio})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, z.r * (0.2 + rp * 0.72), 0, Math.PI * 2); ctx.stroke();
      } else if (z.type === 'boss_freeze') {
        // Square Arknights frost-lock tile warning (no blue circle!)
        const s = z.r * 0.86;
        const br = Math.min(18, s * 0.32);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
        ctx.fillRect(-s, -s, s * 2, s * 2);
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(-s, -s, s * 2, s * 2);
        // 4 bold L-shaped corner lock brackets
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 3.5;
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const sx = corners[k][0], sy = corners[k][1];
          ctx.moveTo(sx * s, sy * (s - br));
          ctx.lineTo(sx * s, sy * s);
          ctx.lineTo(sx * (s - br), sy * s);
        }
        ctx.stroke();
        // Contracting icy diamond core
        const dSize = s * (0.25 + (1 - ratio) * 0.65);
        ctx.fillStyle = `rgba(56, 189, 248, ${0.22 + (1 - ratio) * 0.25})`;
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -dSize); ctx.lineTo(dSize, 0); ctx.lineTo(0, dSize); ctx.lineTo(-dSize, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (z.type === 'holy_ritual') {
        // 启圣仪式：3×3 格金色圣光区，四角圣徽 + 中心脉动圣环与旋转菱形印记
        const s = z.r * 0.86;
        const br = Math.min(20, s * 0.34);
        ctx.save();
        ctx.globalAlpha = Math.min(1, z.life / 0.5) * (0.82 + 0.18 * Math.sin(state.time * 8 + i));
        // 橙红警示底 + 白金边框：在拉特兰金色地砖/红色长廊上也能一眼辨认出危险区
        ctx.fillStyle = 'rgba(255, 196, 54, 0.20)';
        ctx.fillRect(-s, -s, s * 2, s * 2);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.lineWidth = 7;
        ctx.strokeRect(-s, -s, s * 2, s * 2);
        ctx.strokeStyle = '#fff7ed';
        ctx.lineWidth = 3;
        ctx.strokeRect(-s, -s, s * 2, s * 2);
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 5.5;
        const hcorners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const sx = hcorners[k][0], sy = hcorners[k][1];
          ctx.moveTo(sx * s, sy * (s - br));
          ctx.lineTo(sx * s, sy * s);
          ctx.lineTo(sx * (s - br), sy * s);
        }
        ctx.stroke();
        // 斜十字警示纹
        ctx.strokeStyle = 'rgba(255, 247, 237, 0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-s * 0.56, -s * 0.56); ctx.lineTo(s * 0.56, s * 0.56);
        ctx.moveTo(s * 0.56, -s * 0.56); ctx.lineTo(-s * 0.56, s * 0.56);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 247, 237, 0.92)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, s * 0.46, 0, Math.PI * 2); ctx.stroke();
        ctx.save();
        ctx.rotate(state.time * 1.4 + i);
        const ds = s * 0.3;
        ctx.fillStyle = 'rgba(251, 146, 60, 0.55)';
        ctx.strokeStyle = '#fff7ed';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(0, -ds); ctx.lineTo(ds, 0); ctx.lineTo(0, ds); ctx.lineTo(-ds, 0); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
        ctx.restore();
      } else if (z.type === 'mortar') {
        const mainCol = z.color || '#ef4444';
        ctx.fillStyle = 'rgba(239,68,68,0.14)';
        ctx.beginPath(); ctx.arc(0, 0, z.r, 0, Math.PI * 2); ctx.fill();
        ctx.setLineDash([8, 6]);
        ctx.strokeStyle = mainCol;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.setLineDash([]);
        // Crosshair ticks
        ctx.strokeStyle = mainCol;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-z.r * 0.25, 0); ctx.lineTo(z.r * 0.25, 0);
        ctx.moveTo(0, -z.r * 0.25); ctx.lineTo(0, z.r * 0.25);
        ctx.stroke();
        // Filling impact core
        ctx.globalAlpha = 0.38;
        ctx.fillStyle = mainCol;
        ctx.beginPath(); ctx.arc(0, 0, z.r * (1 - ratio), 0, Math.PI * 2); ctx.fill();
      } else if (z.type === 'blast') {
        // 8-point fiery starburst explosion + white-gold core + shockwave
        const spikes = 8;
        const rOut = z.r * (0.85 + (1 - ratio) * 0.28);
        const rIn = rOut * 0.48;
        ctx.beginPath();
        for (let k = 0; k < spikes * 2; k++) {
          const a = (k * Math.PI) / spikes + i;
          const rad = k % 2 === 0 ? rOut : rIn;
          if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.globalAlpha = 0.42 * ratio;
        ctx.fillStyle = z.color;
        ctx.fill();
        ctx.globalAlpha = 0.9 * ratio;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.65 * ratio;
        ctx.beginPath(); ctx.arc(0, 0, z.r * 0.28 * ratio, 0, Math.PI * 2); ctx.fill();
      } else if (z.type === 'sword_rain') {
        // Rotating tactical diamond rune + dashed outer ring
        ctx.globalAlpha = 0.85 * ratio;
        ctx.setLineDash([10, 6]);
        ctx.strokeStyle = z.color;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, z.r, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.rotate(state.time * 1.4);
        ctx.fillStyle = z.color;
        ctx.globalAlpha = 0.16 * ratio;
        ctx.beginPath();
        ctx.moveTo(0, -z.r * 0.82); ctx.lineTo(z.r * 0.82, 0); ctx.lineTo(0, z.r * 0.82); ctx.lineTo(-z.r * 0.82, 0);
        ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.72 * ratio;
        ctx.lineWidth = 2; ctx.stroke();
      } else if (z.type === 'saria_aura') {
        // Rotating hexagonal sanctuary field + floating heal/foxfire sparkles
        ctx.globalAlpha = 0.2 * ratio;
        ctx.fillStyle = z.color;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3 + state.time * 0.5;
          const hx = Math.cos(a) * z.r, hy = Math.sin(a) * z.r;
          if (k === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.75 * ratio;
        ctx.strokeStyle = z.color;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.globalAlpha = 0.85 * ratio;
        ctx.fillStyle = '#fef9c3';
        for (let s = 0; s < 4; s++) {
          const sa = state.time * 1.6 + (s * Math.PI) / 2;
          const sx = Math.cos(sa) * z.r * 0.55;
          const sy = Math.sin(sa) * z.r * 0.55 - ((state.time * 18 + s * 9) % 16);
          ctx.fillRect(sx - 1.5, sy - 5, 3, 10);
          ctx.fillRect(sx - 5, sy - 1.5, 10, 3);
        }
      } else if (z.type === 'ring') {
        // Crisp double tactical shockwave + 8 radial ticks
        const rr = z.r * (0.72 + (1 - ratio) * 0.34);
        ctx.globalAlpha = 0.88 * ratio;
        ctx.strokeStyle = z.color;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 0.45 * ratio;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(0, 0, rr * 0.82, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * rr * 0.86, Math.sin(a) * rr * 0.86);
          ctx.lineTo(Math.cos(a) * rr * 1.04, Math.sin(a) * rr * 1.04);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  function saveRunSnapshot() {
    if (!state || !state.running || state.ended) return;
    try {
      const p = state.player;
      const snap = {
        v: 1,
        savedAt: Date.now(),
        mapId: state.mapId,
        runBossId: state.runBossId,
        leadId: state.leadId,
        diffId: state.diffId || 'cl0',
        challengeMode: !!state.challengeMode,
        squadId: state.squadId || null,
        contracts: (state.contracts || []).slice(),
        endless: !!state.endless,
        endlessStartTime: state.endlessStartTime || 0,
        endlessBossTimer: state.endlessBossTimer,
        endlessBossCount: state.endlessBossCount,
        metaDmgMult: state.metaDmgMult,
        metaSpdMult: state.metaSpdMult,
        maxSupports: state.maxSupports,
        metaSpMult: state.metaSpMult,
        metaXpMult: state.metaXpMult,
        metaPickupMult: state.metaPickupMult,
        relicSlots: state.relicSlots || 0,
        freeRerolls: state.freeRerolls,
        revivesLeft: state.revivesLeft,
        hadEvolution: !!state.hadEvolution,
        time: state.time,
        kills: state.kills,
        ingots: state.ingots,
        robbedKannott: !!state.robbedKannott,
        level: state.level,
        xp: state.xp,
        xpNeed: state.xpNeed,
        timelineDone: state.timelineDone,
        usedEncounters: state.usedEncounters,
        dmgBySource: state.dmgBySource,
        relics: state.relics,
        supports: state.supports,
        yanMode: state.yanMode,
        yanTimer: state.yanTimer,
        waveEventTimer: state.waveEventTimer,
        waveEventIdx: state.waveEventIdx,
        baseMaxHp: state.baseMaxHp || p.maxHp,
        player: {
          x: p.x, y: p.y, hp: p.hp, maxHp: p.maxHp,
          shield: p.shield, sp: p.sp, spMax: p.spMax, nervous: p.nervous
        }
      };
      localStorage.setItem(RUN_SAVE_KEY, JSON.stringify(snap));
    } catch (e) {}
  }

  function clearRunSnapshot() {
    try { localStorage.removeItem(RUN_SAVE_KEY); } catch (e) {}
  }

  function getSavedRunInfo() {
    try {
      const raw = localStorage.getItem(RUN_SAVE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      const D = window.ARK.DATA;
      if (!s || !D.MAPS[s.mapId] || !D.LEADS[s.leadId]) return null;
      return {
        mapId: s.mapId,
        mapName: D.MAPS[s.mapId].name,
        leadId: s.leadId,
        leadName: D.LEADS[s.leadId].name,
        time: s.time || 0,
        level: s.level || 1,
        challengeMode: !!s.challengeMode,
        endless: !!s.endless
      };
    } catch (e) {
      return null;
    }
  }

  function resumeSavedRun() {
    let s = null;
    try {
      const raw = localStorage.getItem(RUN_SAVE_KEY);
      if (raw) s = JSON.parse(raw);
    } catch (e) {}
    const D = window.ARK.DATA;
    if (!s || !D.MAPS[s.mapId] || !D.LEADS[s.leadId]) return false;

    startRun(s.mapId, s.leadId, { squadId: s.squadId, contracts: s.contracts, meta: {} });
    if (s.runBossId && D.BOSSES[s.runBossId] && (!Array.isArray(state.map.bossIds) || state.map.bossIds.indexOf(s.runBossId) >= 0 || state.map.bossId === s.runBossId)) state.runBossId = s.runBossId;
    state.endless = !!s.endless;
    state.endlessStartTime = s.endlessStartTime != null ? s.endlessStartTime : Math.min(s.time || 0, 480);
    state.endlessBossTimer = s.endlessBossTimer != null ? s.endlessBossTimer : 80;
    state.endlessBossCount = s.endlessBossCount || 0;
    state.metaDmgMult = s.metaDmgMult || 1;
    state.metaSpdMult = s.metaSpdMult || 1;
    state.maxSupports = s.maxSupports || 3;
    state.metaSpMult = s.metaSpMult || 1;
    state.metaXpMult = s.metaXpMult || 1;
    state.metaPickupMult = s.metaPickupMult || 1;
    state.freeRerolls = s.freeRerolls || 0;
    state.revivesLeft = s.revivesLeft || 0;
    state.hadEvolution = !!s.hadEvolution;
    state.time = s.time || 0;
    state.kills = s.kills || 0;
    state.ingots = s.ingots != null ? s.ingots : 12;
    state.robbedKannott = !!s.robbedKannott;
    state.level = s.level || 1;
    state.xp = s.xp || 0;
    state.xpNeed = s.xpNeed || 90;
    state.timelineDone = Object.assign({ enc1: false, shop1: false, midBoss: false, enc2: false, shop2: false, enc3: false, bossWarn: false, boss: false }, s.timelineDone || {});
    state.usedEncounters = s.usedEncounters || {};
    state.dmgBySource = s.dmgBySource || {};
    state.relics = Array.isArray(s.relics) ? s.relics.filter((id) => !!D.RELICS[id]) : [];
    state.relicSet = new Set(state.relics);
    state.relicSlots = Number(s.relicSlots) || 0;
    state.relicMods = null;
    viewStamp = -1;
    state.supports = s.supports || {};
    state.yanMode = s.yanMode || 'bright';
    state.yanTimer = s.yanTimer != null ? s.yanTimer : 15;
    state.waveEventTimer = s.waveEventTimer != null ? s.waveEventTimer : 115;
    state.waveEventIdx = s.waveEventIdx || 0;
    if (s.baseMaxHp) state.baseMaxHp = Number(s.baseMaxHp) || state.baseMaxHp;
    if (s.player) {
      state.player.x = Number(s.player.x) || 0;
      state.player.y = Number(s.player.y) || 0;
      state.player.maxHp = Number(s.player.maxHp) || state.player.maxHp;
      state.player.hp = Math.max(1, Math.min(state.player.maxHp, Number(s.player.hp) || state.player.maxHp));
      state.player.shield = Number(s.player.shield) || 0;
      state.player.spMax = Number(s.player.spMax) || state.player.spMax;
      state.player.sp = Number(s.player.sp) || 0;
      state.player.nervous = Number(s.player.nervous) || 0;
    }
    // 读档后按恢复的支援位重算羁绊，并校正【独行】主控动态生命上限
    invalidateBonds();
    syncBondHp();
    state.player.invuln = 1.5;
    state.cam.x = state.player.x;
    state.cam.y = state.player.y;
    addToast('已恢复上次中断的行动进度（1.5s 保护无敌）', '#c89b3c');
    if (uiCallbacks.onHudUpdate) uiCallbacks.onHudUpdate(getHudSnapshot());
    return true;
  }

  function setLiteMode(v) {
    liteMode = !!v;
  }

  function getLiteMode() {
    return liteMode;
  }

  function setAutoSkill(v) {
    autoSkill = !!v;
  }

  function getAutoSkill() {
    return autoSkill;
  }

  return {
    init,
    startRun,
    continueEndless,
    settleEndless,
    stopRun,
    setPaused,
    toggleMouseFollow,
    setTouchCtrlMode,
    getTouchCtrlMode,
    setAutoSkill,
    getAutoSkill,
    setLiteMode,
    getLiteMode,
    getSavedRunInfo,
    resumeSavedRun,
    clearRunSnapshot,
    tryDash,
    tryCastSkill,
    applyLevelChoice,
    rerollLevelUp,
    applyEncounterChoice,
    buyShopRelic,
    buyShopRecruit,
    buyShopHeal,
    robKannott,
    closeShop,
    closeChest,
    applyChestPicks,
    getRelicOverflowState,
    resolveRelicOverflow,
    setRenderQuality,
    getRenderQuality,
    setFpsCap,
    getFpsCap,
    getPerfStats,
    getBlockingModalIds: () => BLOCKING_MODAL_IDS.slice(),
    getHudSnapshot,
    previewBondChanges,
    // 只读调试入口：自动化测试用来检查当前波次 / 刷怪池，游戏逻辑不依赖它
    getDebugState: () => state
  };
})();
