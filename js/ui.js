window.ARK = window.ARK || {};

(function () {
  const D = window.ARK.DATA;
  const Assets = window.ARK.Assets;
  const Engine = window.ARK.Engine;
  const Audio = window.ARK.Audio;

  const META_KEY = 'ark_meta_v1';
  let meta = loadMeta();

  let prepStep = 'title'; // 'title' | 'lead' | 'map'
  let selectedMapId = 'chernobog';
  let selectedLeadId = 'silverash';
  let selectedSquadId = 'guard';
  let selectedContracts = [];
  let isPaused = false;
  let currentShopItems = [];
  let currentShopRefresh = null;
  let rotateDismissed = false;
  let inBattle = false;
  let isTouchUI = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  const el = (id) => document.getElementById(id);

  const TOUCH_CTRL_KEY = 'ark_touch_ctrl_v1';
  const TOUCH_CTRL_ORDER = ['dpad', 'follow', 'joy'];
  const TOUCH_CTRL_LABELS = { dpad: '八向十字键', follow: '按住指向跟随', joy: '浮动摇杆' };
  const TOUCH_CTRL_TIPS = {
    dpad: '操控模式：八向十字键（按住 ◀/▶ 即可纯左右移动，不触发浏览器翻页）',
    follow: '操控模式：按住屏幕指向跟随（按住任意位置，干员自动朝手指移动）',
    joy: '操控模式：经典浮动摇杆'
  };
  let touchCtrlMode = (() => {
    try {
      const saved = localStorage.getItem(TOUCH_CTRL_KEY);
      return TOUCH_CTRL_ORDER.indexOf(saved) !== -1 ? saved : 'dpad';
    } catch (e) {
      return 'dpad';
    }
  })();

  function applyTouchCtrlMode(mode, notify) {
    if (TOUCH_CTRL_ORDER.indexOf(mode) === -1) mode = 'dpad';
    touchCtrlMode = mode;
    try { localStorage.setItem(TOUCH_CTRL_KEY, mode); } catch (e) {}
    if (Engine.setTouchCtrlMode) Engine.setTouchCtrlMode(mode);
    const hud = el('hud');
    if (hud) {
      hud.classList.remove('ctrl-dpad', 'ctrl-follow', 'ctrl-joy');
      hud.classList.add(`ctrl-${mode}`);
    }
    const btn = el('btn-touch-ctrl');
    if (btn) btn.textContent = TOUCH_CTRL_LABELS[mode];
    if (notify) showToast(TOUCH_CTRL_TIPS[mode], '#c89b3c');
  }

  function setTouchMode(enabled) {
    isTouchUI = !!enabled;
    const hud = el('hud');
    const tc = el('touch-controls');
    const pm = el('pause-modal');
    if (hud) hud.classList.toggle('touch-mode', isTouchUI);
    if (tc) tc.classList.toggle('hidden', !isTouchUI);
    if (pm) pm.classList.toggle('touch-mode', isTouchUI);
    applyTouchCtrlMode(touchCtrlMode, false);
    checkOrientationGuard();
  }

  function loadMeta() {
    const def = {
      orundum: 0,
      upgrades: { hp: 0, atk: 0, spd: 0, ingot: 0, squad: 0, sp: 0, xp: 0, pickup: 0, reroll: 0, slot: 0, revive: 0 },
      clearedMaps: [],
      endings: [],
      relics: [],
      medals: [],
      bestKills: 0
    };
    try {
      const raw = localStorage.getItem(META_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      return {
        orundum: Number(parsed.orundum) || 0,
        upgrades: Object.assign({ hp: 0, atk: 0, spd: 0, ingot: 0, squad: 0, sp: 0, xp: 0, pickup: 0, reroll: 0, slot: 0, revive: 0 }, parsed.upgrades || {}),
        clearedMaps: Array.isArray(parsed.clearedMaps) ? parsed.clearedMaps : [],
        endings: Array.isArray(parsed.endings) ? parsed.endings : [],
        relics: Array.isArray(parsed.relics) ? parsed.relics : [],
        medals: Array.isArray(parsed.medals) ? parsed.medals : [],
        bestKills: Number(parsed.bestKills) || 0
      };
    } catch (e) {
      return def;
    }
  }

  function saveMeta() {
    try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {}
  }

  function encodeSaveCode(data) {
    const json = JSON.stringify(data);
    const bytes = encodeURIComponent(json).replace(/%([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
    return 'ARK1:' + btoa(bytes);
  }

  function decodeSaveCode(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed.startsWith('ARK1:')) throw new Error('Invalid prefix');
    const bin = atob(trimmed.slice(5).trim());
    const uri = Array.prototype.map.call(bin, (ch) => '%' + ('00' + ch.charCodeAt(0).toString(16)).slice(-2)).join('');
    const parsed = JSON.parse(decodeURIComponent(uri));
    if (!parsed || typeof parsed !== 'object') throw new Error('Invalid payload');
    const cleanUpgrades = { hp: 0, atk: 0, spd: 0, ingot: 0, squad: 0, sp: 0, xp: 0, pickup: 0, reroll: 0, slot: 0, revive: 0 };
    const srcUp = parsed.upgrades || {};
    Object.keys(cleanUpgrades).forEach((k) => {
      const def = D.META_UPGRADES && D.META_UPGRADES[k];
      const maxLv = def ? def.maxLv : 5;
      const val = Math.floor(Number(srcUp[k]) || 0);
      cleanUpgrades[k] = Math.max(0, Math.min(maxLv, val));
    });
    return {
      orundum: Math.max(0, Math.floor(Number(parsed.orundum) || 0)),
      upgrades: cleanUpgrades,
      clearedMaps: Array.isArray(parsed.clearedMaps) ? parsed.clearedMaps.filter((x) => typeof x === 'string') : [],
      endings: Array.isArray(parsed.endings) ? parsed.endings.filter((x) => typeof x === 'string') : [],
      relics: Array.isArray(parsed.relics) ? parsed.relics.filter((x) => typeof x === 'string') : [],
      medals: Array.isArray(parsed.medals) ? parsed.medals.filter((x) => typeof x === 'string') : [],
      bestKills: Math.max(0, Math.floor(Number(parsed.bestKills) || 0))
    };
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function enterFullscreenLandscape(showFeedback) {
    const docEl = document.documentElement;
    const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    const tipMsg = '当前浏览器不支持网页自动全屏/锁横屏，请关闭手机「竖屏锁定」后直接横放手机';

    if (showFeedback && isFs) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) exit.call(document).catch(() => {});
      return;
    }

    try {
      const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.msRequestFullscreen;
      if (!req) {
        if (showFeedback) showToast(tipMsg, '#facc15');
        return;
      }
      const res = req.call(docEl);
      const tryLock = () => {
        if (screen.orientation && screen.orientation.lock) {
          screen.orientation.lock('landscape').catch(() => {
            if (showFeedback) showToast('已进入全屏；若未自动横屏，请关闭「竖屏锁定」后横放手机', '#facc15');
          });
        } else if (showFeedback) {
          showToast('已进入全屏；若未自动横屏，请关闭「竖屏锁定」后横放手机', '#c89b3c');
        }
      };
      if (res && typeof res.then === 'function') {
        res.then(tryLock).catch(() => {
          if (showFeedback) showToast(tipMsg, '#c89b3c');
        });
      } else {
        tryLock();
      }
    } catch (e) {
      if (showFeedback) showToast(tipMsg, '#facc15');
    }
  }

  function checkOrientationGuard() {
    const overlay = el('rotate-overlay');
    const isPortraitMobile = isTouchUI && window.innerHeight > window.innerWidth && window.innerWidth < 900;
    if (inBattle && isPortraitMobile && !rotateDismissed) {
      overlay.classList.remove('hidden');
    } else {
      overlay.classList.add('hidden');
    }
  }

  function showPrepStep(step) {
    prepStep = step;
    el('step-title').classList.toggle('hidden', step !== 'title');
    el('step-lead').classList.toggle('hidden', step !== 'lead');
    el('step-map').classList.toggle('hidden', step !== 'map');
    el('header-orundum').textContent = meta.orundum;
    if (step === 'title') {
      const resumeBtn = el('btn-resume-run');
      const saved = Engine.getSavedRunInfo ? Engine.getSavedRunInfo() : null;
      if (resumeBtn) {
        if (saved) {
          resumeBtn.classList.remove('hidden');
          resumeBtn.textContent = `▸ 继续上次行动（${saved.mapName} · ${fmtTime(saved.time)} · Lv.${saved.level}）`;
        } else {
          resumeBtn.classList.add('hidden');
        }
      }
    }
    if (step === 'lead') renderLeadStep();
    if (step === 'map') renderMapStep();
  }

  function renderLeadStep() {
    const ld = D.LEADS[selectedLeadId];
    const hpVal = ld.hp + (meta.upgrades.hp || 0) * 15;
    const atkPct = Math.round((ld.atk / 32) * 100);
    const hpPct = Math.min(100, Math.round((hpVal / 240) * 100));
    const spdPct = Math.min(100, Math.round((ld.speed / 250) * 100));
    const spPct = Math.min(100, Math.round((ld.spRegen / 4.4) * 100));
    const portraitSrc = Assets.getSrc(`op_${ld.id}_cutin`) || Assets.getSrc(`op_${ld.id}_avatar`);

    el('lead-showcase').innerHTML = `
      <div class="showcase-portrait" style="border-color:${ld.color}">
        ${portraitSrc ? `<img src="${portraitSrc}" alt="" />` : `<div class="showcase-glyph" style="color:${ld.color}">${ld.icon}</div>`}
      </div>
      <div class="showcase-info">
        <div class="showcase-head">
          <div class="showcase-name">${ld.name}</div>
          <div class="showcase-role" style="border-left-color:${ld.color};color:${ld.color}">${ld.role}</div>
          ${ld.atkMode ? `<span class="atk-mode ${ld.atkMode}">${ld.atkMode === 'melee' ? '近战' : '远程'}</span>` : ''}
        </div>
        ${ld.atkModeNote ? `<div class="atk-mode-note">攻击方式：${ld.atkModeNote}</div>` : ''}
        ${ld.quote ? `<div class="showcase-quote">“${ld.quote}”</div>` : ''}
        <div class="stat-bars">
          <div class="stat-bar-item">
            <div class="stat-bar-top"><span>生命</span><b class="mono">${hpVal}</b></div>
            <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${hpPct}%;background:#22c55e"></div></div>
          </div>
          <div class="stat-bar-item">
            <div class="stat-bar-top"><span>机动</span><b class="mono">${ld.speed}</b></div>
            <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${spdPct}%;background:#38bdf8"></div></div>
          </div>
          <div class="stat-bar-item">
            <div class="stat-bar-top"><span>火力</span><b class="mono">${ld.atk}</b></div>
            <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${Math.min(100, atkPct)}%;background:#f97316"></div></div>
          </div>
          <div class="stat-bar-item">
            <div class="stat-bar-top"><span>技力回复</span><b class="mono">${ld.spRegen}/s</b></div>
            <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${spPct}%;background:#facc15"></div></div>
          </div>
        </div>
        <div class="showcase-cards">
          <div class="info-block" style="border-left-color:${ld.color}">
            <b>主动大招 · ${ld.skillName}（SP ${ld.spMax}）</b>
            <span>${ld.skillDesc}</span>
          </div>
          <div class="info-block talent">
            <b>干员天赋 · ${ld.talentName}</b>
            <span>${ld.talentDesc}</span>
          </div>
        </div>
      </div>
    `;

    const roster = el('lead-roster');
    roster.innerHTML = '';
    Object.values(D.LEADS).forEach((op) => {
      const av = Assets.getSrc(`op_${op.id}_avatar`);
      const card = document.createElement('div');
      card.className = `roster-card ${selectedLeadId === op.id ? 'active' : ''}`;
      card.innerHTML = `
        <div class="roster-thumb" style="border-color:${op.color}">${av ? `<img src="${av}" alt="">` : op.icon}</div>
        <div class="roster-name">${op.name}</div>
        <div class="roster-role">${op.role}</div>
      `;
      card.onclick = () => {
        Audio.click();
        selectedLeadId = op.id;
        renderLeadStep();
      };
      roster.appendChild(card);
    });
  }

  function renderMapStep() {
    // 开局分队
    const squadBox = el('squad-selector');
    const squadDesc = el('squad-desc');
    const squads = D.SQUADS || [];
    if (squadBox) {
      if (!squads.some((s) => s.id === selectedSquadId)) selectedSquadId = squads[0] ? squads[0].id : null;
      squadBox.innerHTML = '';
      squads.forEach((sq) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `chip-btn ${selectedSquadId === sq.id ? 'active' : ''}`;
        if (selectedSquadId === sq.id) btn.style.borderColor = sq.color;
        btn.style.setProperty('--chip-color', sq.color);
        btn.innerHTML = `<b>${sq.name}</b><span class="mono">${sq.tag}</span>`;
        btn.onclick = () => {
          Audio.click();
          selectedSquadId = sq.id;
          renderMapStep();
        };
        squadBox.appendChild(btn);
      });
    }
    const curSquad = squads.find((s) => s.id === selectedSquadId);
    if (squadDesc) squadDesc.textContent = curSquad ? curSquad.desc : '';

    // 危机合约：条数不限，按词条分组（每组 Ⅰ/Ⅱ/Ⅲ 档细分），难度 = 词条权重之和
    const contractBox = el('contract-selector');
    const contractDesc = el('contract-desc');
    const contracts = D.CONTRACTS || [];
    const groups = D.CONTRACT_GROUPS || [];
    selectedContracts = selectedContracts.filter((id) => contracts.some((c) => c.id === id));
    if (contractBox) {
      contractBox.innerHTML = '';
      groups.forEach((gp) => {
        const items = contracts.filter((c) => c.group === gp.id);
        if (!items.length) return;
        const row = document.createElement('div');
        row.className = 'contract-group';
        const head = document.createElement('div');
        head.className = 'contract-group-head';
        head.style.setProperty('--group-color', gp.color);
        head.innerHTML = `<span class="mono">${gp.en}</span><b>${gp.name}</b>`;
        row.appendChild(head);
        const chips = document.createElement('div');
        chips.className = 'chip-row chip-row-contract';
        items.forEach((ct) => {
          const on = selectedContracts.indexOf(ct.id) !== -1;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `chip-btn chip-contract ${on ? 'active' : ''}`;
          btn.style.setProperty('--chip-color', ct.color || gp.color);
          if (on) btn.style.borderColor = ct.color || gp.color;
          const tierTxt = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ'][ct.tier || 1] || 'Ⅰ';
          btn.innerHTML = `<b>${ct.name}<i class="chip-tier">${tierTxt}</i></b><span>${ct.desc}</span><em class="chip-weight mono">W${ct.weight || 1} · ×+${Math.round((ct.orundum || 0) * 100)}%</em>`;
          btn.onclick = () => {
            const idx = selectedContracts.indexOf(ct.id);
            if (idx !== -1) selectedContracts.splice(idx, 1);
            else selectedContracts.push(ct.id);
            Audio.click();
            renderMapStep();
          };
          chips.appendChild(btn);
        });
        row.appendChild(chips);
        contractBox.appendChild(row);
      });
      // 一键清空
      const resetRow = document.createElement('div');
      resetRow.className = 'contract-reset-row';
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'chip-btn chip-reset';
      resetBtn.innerHTML = `<b>全部解除</b><span>清空所有已签合约</span>`;
      resetBtn.onclick = () => {
        if (!selectedContracts.length) return;
        Audio.click();
        selectedContracts = [];
        renderMapStep();
      };
      resetRow.appendChild(resetBtn);
      contractBox.appendChild(resetRow);
    }

    const pickedWeight = selectedContracts.reduce((sum, id) => {
      const c = contracts.find((x) => x.id === id);
      return sum + (c ? c.weight || 1 : 0);
    }, 0);
    const grades = D.CONTRACT_GRADES || [];
    let grade = grades[0] || { tag: 'CL0', name: '常规作战', color: '#9ab3c2' };
    grades.forEach((g) => { if (pickedWeight >= (g.minWeight || 0)) grade = g; });
    const bonus = selectedContracts.reduce((sum, id) => {
      const c = contracts.find((x) => x.id === id);
      return sum + (c ? c.orundum || 0 : 0);
    }, 1);

    const levelBox = el('contract-level');
    if (levelBox) {
      levelBox.style.borderColor = grade.color;
      const tagEl = levelBox.querySelector('.contract-level-tag');
      const nameEl = levelBox.querySelector('.contract-level-name');
      if (tagEl) {
        tagEl.textContent = grade.tag;
        tagEl.style.color = grade.color;
      }
      if (nameEl) nameEl.textContent = grade.name;
    }
    if (contractDesc) {
      contractDesc.textContent = selectedContracts.length === 0
        ? '未签合约 · 结算 ×1.00'
        : `已签 ${selectedContracts.length} 条 · 权重 ${pickedWeight} · 结算合成玉 ×${bonus.toFixed(2)}`;
    }

    const tabs = el('map-tabs');
    tabs.innerHTML = '';
    Object.values(D.MAPS).forEach((m) => {
      const cleared = meta.clearedMaps.indexOf(m.id) !== -1;
      const tab = document.createElement('div');
      tab.className = `map-tab ${selectedMapId === m.id ? 'active' : ''}`;
      tab.innerHTML = `
        <div class="map-tab-accent" style="background:linear-gradient(90deg,${m.accent},${m.accent2})"></div>
        <div class="map-tab-name">${m.name}</div>
        <div class="map-tab-sub">${m.topologyLabel}${cleared ? ' · 已通关' : ''}</div>
      `;
      tab.onclick = () => {
        Audio.click();
        selectedMapId = m.id;
        renderMapStep();
      };
      tabs.appendChild(tab);
    });

    const m = D.MAPS[selectedMapId];
    const bossIds = (Array.isArray(m.bossIds) && m.bossIds.length) ? m.bossIds : [m.bossId];
    const bosses = bossIds.map((id) => D.BOSSES[id]).filter(Boolean);
    const boss = bosses[0];
    const multiBoss = bosses.length > 1;
    const cleared = meta.clearedMaps.indexOf(m.id) !== -1;
    // 地图 PNG 还在加载时先不画像素底图，免得又是"旧素材闪一下再换新图"
    const mapPending = Assets.isPending ? Assets.isPending(`map_${m.id}`) : false;
    const mapBgSrc = Assets.getSrc(`map_${m.id}`) || (mapPending ? '' : (window.ARK.PixelArt && window.ARK.PixelArt.getMapTile(m.id) ? window.ARK.PixelArt.getMapTile(m.id).toDataURL() : ''));
    const bossBoxInner = multiBoss
      ? bosses.map((b) => {
          const bsrc = Assets.getSrc(`boss_${b.id}`) || `assets/enemies/${b.id}.png`;
          return `<span class="briefing-boss-slot" title="${b.title}"><img class="briefing-boss-img" src="${bsrc}" alt="${b.name}" onerror="this.style.visibility='hidden'"></span>`;
        }).join('<i class="briefing-boss-or">或</i>')
      : '';
    const bossSrc = Assets.getSrc(`boss_${boss.id}`) || `assets/enemies/${boss.id}.png`;
    // 敌人图统一尺寸的固定框：立绘未加载完也保留同样的 28px 图标位（img 直接指向资源路径，
    // 加载完成后浏览器自己补上画面；加载失败才显示首字占位），避免"有时候没有立绘、框随名字长短变形"
    const chipHtml = (ids, elite) => (ids || []).map((eid) => {
      const def = D.ENEMIES[eid];
      const esrc = Assets.getSrc(`enemy_${eid}`) || `assets/enemies/${eid}.png`;
      const splitOnly = !!def.summonedOnly;
      const badge = elite ? '<em>精锐</em>' : splitOnly ? '<em class="split">分裂</em>' : '';
      return `<span class="enemy-chip${elite ? ' elite' : splitOnly ? ' split' : ''}" title="${def.name}${splitOnly ? '（被击倒后分裂出现，不直接刷新）' : ''}">`
        + `<span class="enemy-chip-icon"><img src="${esrc}" alt="" onerror="this.style.display='none';this.parentNode.classList.add('missing')"><i>${def.icon || def.name.slice(0, 1)}</i></span>`
        + `<span class="enemy-chip-name">${def.name}</span>${badge}</span>`;
    }).join('');
    const enemyChips = chipHtml(m.enemies, false) + chipHtml(m.elites, true);

    el('map-briefing').innerHTML = `
      <div class="briefing-banner" style="background-image: linear-gradient(90deg, rgba(9,13,22,0.88) 0%, rgba(9,13,22,0.58) 60%, rgba(9,13,22,0.82) 100%), url('${mapBgSrc}'); background-size: cover, 128px 128px; image-rendering: pixelated;">
        <div class="briefing-banner-left">
          <div class="briefing-title" style="color:${m.accent}">${m.name}</div>
          <div class="briefing-en">${m.enName}</div>
          <div class="briefing-badges">
            <span class="briefing-badge" style="border-color:${m.accent};color:${m.accent}">${m.topologyLabel}</span>
            <span class="briefing-badge">单局 8 分钟</span>
            ${cleared ? '<span class="briefing-badge cleared">✓ 已通关</span>' : ''}
          </div>
        </div>
        <div class="briefing-boss-box${multiBoss ? ' multi' : ''}" style="border-color:${boss.color}">${multiBoss ? `<em class="briefing-boss-tag">随机其一</em>${bossBoxInner}` : `<img class="briefing-boss-img" src="${bossSrc}" alt="${boss.name}" onerror="this.style.visibility='hidden'">`}</div>
      </div>
      <div class="briefing-grid">
        <div class="info-block" style="border-left-color:${m.accent}">
          <b>专属限时增益 · ${m.hazardName}</b>
          <span>${m.hazardDesc}</span>
        </div>
        <div class="info-block talent">
          <b>关底强敌 · ${multiBoss ? `随机其一：${bosses.map((b) => b.name).join(' / ')}` : boss.name}</b>
          <span>${m.summary}</span>
        </div>
      </div>
      <div class="info-block" style="border-left-color:#94a3b8">
        <b>区域敌人生态</b>
        <div class="enemy-chips">${enemyChips}</div>
      </div>
    `;

    const ld = D.LEADS[selectedLeadId];
    const av = Assets.getSrc(`op_${ld.id}_avatar`);
    el('selected-lead-pill').innerHTML = `
      ${av ? `<img src="${av}" alt="">` : `<span class="pill-icon" style="color:${ld.color}">${ld.icon}</span>`}
      <span>主控领队：<b>${ld.name}</b> <span style="color:var(--muted);font-size:11px">(${ld.role})</span></span>
    `;
  }

  function renderPrep() {
    showPrepStep(prepStep);
  }

  function showToast(text, color) {
    const wrap = el('toast-container');
    const div = document.createElement('div');
    div.className = 'toast';
    div.style.borderLeftColor = color || '#9ab3c2';
    div.textContent = text;
    wrap.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.25s ease';
      setTimeout(() => div.remove(), 260);
    }, 2600);
  }

  function showBossWarning(bossDef) {
    const banner = el('boss-warn-banner');
    el('boss-warn-sub').textContent = `DETECTED: ${bossDef.name} // ${bossDef.title}`;
    banner.classList.remove('hidden');
    setTimeout(() => banner.classList.add('hidden'), 2800);
  }

  function showSkillCutin(leadDef) {
    const wrap = el('skill-cutin');
    const imgEl = el('cutin-img');
    const cutinSrc = Assets.getSrc(`op_${leadDef.id}_cutin`) || Assets.getSrc(`op_${leadDef.id}_avatar`);
    if (cutinSrc) {
      imgEl.src = cutinSrc;
      imgEl.classList.remove('hidden');
    } else {
      imgEl.classList.add('hidden');
    }
    el('cutin-tag').textContent = 'ACTIVE SKILL // 干员技能展开';
    wrap.classList.remove('evo-cutin');
    el('cutin-op').textContent = `${leadDef.name} // ${leadDef.role}`;
    el('cutin-skill').textContent = leadDef.skillName;
    el('cutin-quote').textContent = leadDef.quote ? `“${leadDef.quote}”` : '';
    wrap.classList.remove('hidden');
    wrap.style.animation = 'none';
    void wrap.offsetWidth;
    wrap.style.animation = '';
    setTimeout(() => wrap.classList.add('hidden'), 1380);
  }

  function showEvoCutin(evo) {
    const wrap = el('skill-cutin');
    const imgEl = el('cutin-img');
    const src = Assets.getSrc(`op_${evo.supportId}_avatar`);
    if (src) {
      imgEl.src = src;
      imgEl.classList.remove('hidden');
    } else {
      imgEl.classList.add('hidden');
    }
    el('cutin-tag').textContent = 'MODULE EVOLUTION // 模组觉醒进化';
    el('cutin-op').textContent = `${evo.opName} // 精英二阶觉醒`;
    el('cutin-skill').textContent = evo.evoName;
    el('cutin-quote').textContent = evo.desc || '';
    wrap.classList.add('evo-cutin');
    wrap.classList.remove('hidden');
    wrap.style.animation = 'none';
    void wrap.offsetWidth;
    wrap.style.animation = '';
    setTimeout(() => {
      wrap.classList.add('hidden');
      wrap.classList.remove('evo-cutin');
    }, 1850);
  }

  // --- HUD write caches: avoid touching the DOM when the value has not changed ---
  const hudTextCache = Object.create(null);
  const hudHtmlCache = Object.create(null);
  const hudWidthCache = Object.create(null);
  const hudColorCache = Object.create(null);
  const hudBorderCache = Object.create(null);

  function hudText(id, val) {
    const v = String(val);
    if (hudTextCache[id] === v) return;
    hudTextCache[id] = v;
    const node = el(id);
    if (node && node.textContent !== v) node.textContent = v;
  }

  function hudHtml(id, val) {
    if (hudHtmlCache[id] === val) return;
    hudHtmlCache[id] = val;
    const node = el(id);
    if (node) node.innerHTML = val;
  }

  function hudWidth(id, pct) {
    const v = `${pct}%`;
    if (hudWidthCache[id] === v) return;
    hudWidthCache[id] = v;
    const node = el(id);
    if (node) node.style.width = v;
  }

  function hudColor(id, val) {
    if (hudColorCache[id] === val) return;
    hudColorCache[id] = val;
    const node = el(id);
    if (node) node.style.color = val;
  }

  function hudBorderColor(id, val) {
    if (hudBorderCache[id] === val) return;
    hudBorderCache[id] = val;
    const node = el(id);
    if (node) node.style.borderColor = val;
  }

  function updateHud(snap) {
    if (!snap) return;
    const squadTag = snap.squadName ? ` · ${snap.squadName.replace('分队', '')}` : '';
    const contractTag = snap.contracts && snap.contracts.length ? ` · 合约×${snap.contracts.length}` : '';
    const clTag = snap.contracts && snap.contracts.length ? `[${snap.diffTag}] ` : '';
    const phaseTag = snap.phaseName ? ` · 第${snap.phaseIndex + 1}/${snap.phaseTotal}波` : '';
    hudText('hud-map-name', clTag + snap.mapName + (snap.endless ? ' [无尽]' : '') + contractTag + squadTag + phaseTag);
    hudText('hud-timer', fmtTime(snap.time));
    hudText('hud-level', snap.level);
    hudText('hud-kills', snap.kills);
    hudText('hud-ingots', snap.ingots);
    hudText('hud-boss-cd', snap.boss ? '交战中' : fmtTime(snap.timeToBoss));
    hudWidth('hud-xp-fill', Math.min(100, (snap.xp / snap.xpNeed) * 100));

    if (showFps) {
      const mp = snap.renderPixels ? (snap.renderPixels / 1e6).toFixed(1) : '0';
      hudText('perf-badge', `${Math.round(snap.fps || 0)} FPS${snap.perfCap ? ' / 上限' + snap.perfCap : ''} · ${(snap.renderScale || 1).toFixed(2)}x · ${mp}MP`);
    }

    const yanChip = el('hud-yan-chip');
    if (snap.hazardType === 'ink_duality') {
      yanChip.classList.remove('hidden');
      const isB = snap.yanMode === 'bright';
      hudText('hud-yan-val', `${isB ? '明·青玉' : '晦·朱砂'} (${snap.yanTimer}s)`);
      hudColor('hud-yan-val', isB ? '#34d399' : '#f87171');
    } else {
      yanChip.classList.add('hidden');
    }

    const relicCap = snap.relicCap || 0;
    const relicCountHtml = relicCap
      ? `<div class="relic-count mono${snap.relics.length >= relicCap ? ' full' : ''}" title="单局藏品上限">${snap.relics.length}/${relicCap}</div>`
      : '';
    hudHtml('hud-relics', relicCountHtml + snap.relics
      .map((rid) => {
        const r = D.RELICS[rid];
        if (!r) return '';
        const src = Assets.getSrc(`relic_${rid}`);
        return `<div class="relic-badge${r.rarity === 'SSR' ? ' ssr-aura' : ''}" style="border-color:${r.color}" title="${r.name}：${r.desc}">${src ? `<img src="${src}" alt="">` : r.icon}</div>`;
      })
      .join(''));

    // 已激活的阵容羁绊：按档位显示Ⅰ/Ⅱ/Ⅲ，悬停查看当前档完整效果
    const activeBonds = (snap.bonds || []).filter((b) => b.tier > 0);
    hudHtml('hud-bonds', activeBonds
      .map((b) => {
        const rom = b.tier === 1 ? 'Ⅰ' : b.tier === 2 ? 'Ⅱ' : b.tier >= 3 ? 'Ⅲ' : '';
        const curText = (b.tiers[b.tier - 1] && b.tiers[b.tier - 1].text) || '';
        const countTxt = b.rule === 'solo' ? '仅 1 名独行' : `${b.count} 人`;
        return `<div class="hud-bond-chip" style="--bond:${b.color};border-color:${b.color}" title="${b.name}${rom ? ' ' + rom : ''}（${countTxt}）：${curText}"><i>${b.icon}</i><span>${b.name}</span><em>${rom || b.count}</em></div>`;
      })
      .join(''));

    // 地图专属限时增益：拾取结晶后显示醒目的倒计时条
    const mb = el('hud-map-buff');
    if (mb) {
      if (snap.mapBuffType && snap.mapBuffTime > 0) {
        mb.classList.remove('hidden');
        mb.style.setProperty('--buff-color', snap.mapBuffColor);
        mb.title = `${snap.mapBuffName}：${snap.mapBuffDesc}`;
        hudText('hud-buff-ico', snap.mapBuffIcon);
        hudText('hud-buff-name', snap.mapBuffName);
        hudText('hud-buff-desc', snap.mapBuffDesc);
        hudText('hud-buff-time', `${Math.ceil(snap.mapBuffTime)}s`);
        hudWidth('hud-buff-fill', Math.max(0, Math.min(100, (snap.mapBuffTime / (snap.mapBuffMax || 15)) * 100)));
      } else {
        mb.classList.add('hidden');
      }
    }

    const bossWrap = el('boss-bar-wrap');
    if (snap.boss) {
      bossWrap.classList.remove('hidden');
      hudText('boss-name', snap.boss.name + (snap.boss.phase === 2 ? ' [二阶段]' : ''));
      hudText('boss-title', snap.boss.title);
      hudText('boss-hp-text', `${snap.boss.hp} / ${snap.boss.maxHp}`);
      hudWidth('boss-bar-fill', Math.max(0, (snap.boss.hp / snap.boss.maxHp) * 100));
    } else {
      bossWrap.classList.add('hidden');
    }

    const leadDef = D.LEADS[snap.leadId];
    const avSrc = Assets.getSrc(`op_${snap.leadId}_avatar`) || Assets.getSrc(`op_${snap.leadId}_sprite`);
    hudBorderColor('hud-lead-avatar', leadDef.color);
    hudHtml('hud-lead-avatar', avSrc ? `<img src="${avSrc}" alt="">` : leadDef.icon);
    hudText('hud-lead-name', snap.leadName);

    const tags = [];
    if (snap.mapBuffType && snap.mapBuffTime > 0) tags.push(`${snap.mapBuffName} ${Math.ceil(snap.mapBuffTime)}s`);
    if (snap.chillTimer > 0) tags.push('寒气冻缓');
    if (snap.shield > 0) tags.push(`护盾 ${snap.shield}`);
    hudText('hud-status-tags', tags.join(' · '));

    hudWidth('hud-hp-fill', Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100)));
    hudText('hud-hp-text', `${snap.hp} / ${snap.maxHp}`);

    const nervWrap = el('hud-nervous-wrap');
    if (snap.hazardType === 'nethersea' || snap.nervous > 0) {
      nervWrap.classList.remove('hidden');
      hudWidth('hud-nervous-fill', Math.min(100, snap.nervous));
      hudText('hud-nervous-text', `神经损伤 ${snap.nervous}%`);
    } else {
      nervWrap.classList.add('hidden');
    }

    hudWidth('hud-sp-fill', Math.min(100, (snap.sp / snap.spMax) * 100));
    hudText('hud-sp-text', snap.skillActive ? '技能展开中' : `SP ${snap.sp} / ${snap.spMax}`);
    hudText('hud-skill-name', snap.skillName);
    const skillBtn = el('btn-cast-skill');
    const skillReady = snap.sp >= snap.spMax && !snap.skillActive;
    skillBtn.classList.toggle('ready', skillReady);

    const dashBtn = el('dash-btn');
    const dashCooling = snap.dashCd > 0.05;
    hudText('hud-dash-cd', dashCooling ? `${snap.dashCd.toFixed(1)}s` : '闪避');
    dashBtn.classList.toggle('ready', !dashCooling);
    dashBtn.classList.toggle('cooling', dashCooling);

    // Sync mobile touch controls
    el('hud').classList.toggle('touch-mode', isTouchUI);
    const tc = el('touch-controls');
    tc.classList.toggle('hidden', !isTouchUI);
    const tSkillBtn = el('touch-skill-btn');
    hudText('touch-skill-lbl', snap.skillActive ? '展开中' : skillReady ? snap.skillName : `SP ${snap.sp}`);
    tSkillBtn.classList.toggle('ready', skillReady);
    const tDashBtn = el('touch-dash-btn');
    hudText('touch-dash-lbl', dashCooling ? `${snap.dashCd.toFixed(1)}s` : '闪避');
    tDashBtn.classList.toggle('ready', !dashCooling);
    tDashBtn.classList.toggle('cooling', dashCooling);

    hudHtml('hud-supports', snap.supports
      .map((s) => {
        const def = D.SUPPORTS[s.id];
        const evo = s.evolved && D.EVOLUTIONS[s.id];
        const src = Assets.getSrc(`op_${s.id}_avatar`) || Assets.getSrc(`op_${s.id}_sprite`);
        const tip = evo ? `${def.name}【模组觉醒·${evo.name}】：${evo.desc}` : `${def.name} Lv.${s.level}：${def.levels[s.level - 1]}`;
        return `
          <div class="sup-slot ${s.evolved ? 'evo' : s.level >= 5 ? 'e2' : ''}" title="${tip}">
            <div class="sup-slot-icon" style="color:${def.color}">${src ? `<img src="${src}" alt="">` : def.icon}</div>
            <div class="sup-lv">${s.evolved ? '觉醒' : s.level >= 5 ? '精二' : `Lv.${s.level}`}</div>
          </div>
        `;
      })
      .join(''));

    hudText('btn-mouse-toggle', snap.mouseFollow ? '鼠标跟随' : '键盘 WASD');
  }

  function getEvoHintForRelic(relicId, snap) {
    const evos = Object.values(D.EVOLUTIONS || {});
    const match = evos.find((ev) => ev.relicId === relicId);
    if (!match) return '';
    const sup = D.SUPPORTS[match.supportId];
    if (!sup) return '';
    const owned = snap && snap.supports && snap.supports.find((s) => s.id === match.supportId);
    const label = owned ? `可觉醒【${sup.name}】` : `搭配【${sup.name}】精二可觉醒`;
    return `<div class="evo-hint-badge">★ ${label}</div>`;
  }

  function renderLevelCards(choices) {
    const snap = Engine.getHudSnapshot();
    const grid = el('levelup-grid');
    grid.innerHTML = '';
    choices.forEach((c) => {
      const card = document.createElement('div');
      card.className = 'draft-card';
      card.style.borderTop = `3px solid ${c.color}`;
      let iconSrc = null;
      let iconFallback = '补';
      let badgeHtml = '';
      let pipsHtml = '';
      let hintHtml = '';
      let iconSs = '';
      const trackLabel = c.track === 'support' ? `支援位 ${c.slotText || ''}` : c.track === 'tactic' ? `战术位 ${c.slotText || ''}` : '后勤补给';
      const trackHtml = `<span class="track-tag track-${c.track || 'supply'}">${trackLabel}</span>`;
      if (c.kind === 'support') {
        const sd = D.SUPPORTS[c.id];
        iconSrc = Assets.getSrc(`op_${c.id}_avatar`);
        iconFallback = sd ? sd.icon : '援';
        badgeHtml = `<span class="rarity-tag tag-op">${c.nextLv === 5 ? '精二' : `LV.${c.nextLv}`}</span>`;
        let pips = '';
        for (let p = 1; p <= 5; p++) pips += `<i class="${p <= c.nextLv ? 'on' : ''} ${p === 5 && c.nextLv === 5 ? 'e2' : ''}"></i>`;
        pipsHtml = `<div class="lv-pips">${pips}</div>`;
        if (sd && sd.evoRelic && D.RELICS[sd.evoRelic]) {
          const hasRel = snap && snap.relics && snap.relics.indexOf(sd.evoRelic) !== -1;
          hintHtml = `<div class="evo-hint-badge">★ ${hasRel ? '已持有' : '模组：'}【${D.RELICS[sd.evoRelic].name}】→ ${sd.evoName}</div>`;
        }
        // 羁绊预览：这张支援牌会让哪些盟约激活 / 升级，或令【独行】失效
        const bondChanges = Engine.previewBondChanges ? Engine.previewBondChanges(c.id) : [];
        bondChanges.forEach((ch) => {
          if (ch.lost) {
            hintHtml += `<div class="evo-hint-badge bond-hint-badge" style="border-color:#64748b;color:#94a3b8">⚠ 羁绊失效【${ch.name}】：${ch.text}</div>`;
          } else {
            hintHtml += `<div class="evo-hint-badge bond-hint-badge" style="border-color:${ch.color};color:${ch.color}">◆ 羁绊${ch.tierBefore === 0 ? '激活' : '升级'}【${ch.name}】${ch.countBefore}→${ch.countAfter}</div>`;
          }
        });
      } else if (c.kind === 'relic') {
        const rd = D.RELICS[c.id];
        iconSrc = Assets.getSrc(`relic_${c.id}`);
        iconFallback = rd ? rd.icon : '藏';
        const rar = (rd && rd.rarity) || 'R';
        badgeHtml = `<span class="rarity-tag tag-${rar.toLowerCase()}">${rar}</span>`;
        hintHtml = getEvoHintForRelic(c.id, snap);
        if (rar === 'SSR') {
          iconSs = ' ssr-aura';
          card.classList.add('ssr-card');
        }
        if (snap && snap.relicCap && snap.relics && snap.relics.length >= snap.relicCap) {
          hintHtml += `<div class="evo-hint-badge" style="border-color:#f59e0b;color:#fcd34d">藏品栏已满：选中后可选「替换 / 分解」</div>`;
        }
      } else {
        iconSrc = Assets.getSrc('supply_medkit');
        badgeHtml = `<span class="rarity-tag tag-n">补给</span>`;
      }
      card.innerHTML = `
        <div class="draft-card-head">
          <div class="draft-icon-box${iconSs}" style="border-color:${c.color}">${iconSrc ? `<img src="${iconSrc}" alt="">` : iconFallback}</div>
          <div class="draft-head-meta">
            <div class="draft-sub-row">${trackHtml}${badgeHtml}<span class="draft-sub">${c.subtitle}</span></div>
            <div class="draft-title">${c.title}</div>
            ${pipsHtml}
          </div>
        </div>
        <div class="draft-desc">${c.desc}</div>
        ${hintHtml}
      `;
      card.onclick = () => {
        Audio.click();
        el('levelup-modal').classList.add('hidden');
        Engine.applyLevelChoice(c);
      };
      grid.appendChild(card);
    });
  }

  function showLevelUpModal(choices, level, rerollCost, ingots, freeRerolls) {
    const snap = Engine.getHudSnapshot();
    const curSup = snap && snap.supports ? snap.supports.length : 0;
    const maxSup = (snap && snap.maxSupports) || 3;
    const curRelics = snap && snap.relics ? snap.relics.length : 0;
    const relicCap = (snap && snap.relicCap) || 8;
    el('levelup-title').textContent = `Lv.${level} — 选择升级（支援 ${curSup} / ${maxSup} · 战术 ${curRelics} / ${relicCap}）`;
    const rrBtn = el('btn-levelup-reroll');
    const fmtReroll = (cost, ing, free) => {
      if (cost === 0) return '刷新选项 (骰子免费)';
      if (free > 0) return `免费刷新 (剩余 ${free} 次)`;
      return `刷新选项 (${cost} 锭 / 持有 ${ing})`;
    };
    rrBtn.textContent = fmtReroll(rerollCost, ingots, freeRerolls || 0);
    rrBtn.onclick = () => {
      const res = Engine.rerollLevelUp();
      if (!res) {
        showToast('源石锭不足（需要 6 锭）！', '#ef4444');
        return;
      }
      Audio.click();
      rrBtn.textContent = fmtReroll(res.cost, res.ingots, res.freeRerolls || 0);
      renderLevelCards(res.choices);
    };
    renderLevelCards(choices);
    el('levelup-modal').classList.remove('hidden');
  }

  function showEncounterModal(enc) {
    el('enc-badge').textContent = enc.badge || '不期而遇';
    el('enc-title').textContent = enc.title;
    el('enc-text').textContent = enc.text;
    const box = el('enc-choices');
    box.innerHTML = '';
    enc.choices.forEach((ch) => {
      const btn = document.createElement('button');
      btn.className = 'enc-btn';
      btn.innerHTML = `<b>${ch.label}</b><span>${ch.desc}</span>`;
      btn.onclick = () => {
        Audio.click();
        el('encounter-modal').classList.add('hidden');
        Engine.applyEncounterChoice(ch);
      };
      box.appendChild(btn);
    });
    el('encounter-modal').classList.remove('hidden');
  }

  function showShopModal(items, ingots) {
    currentShopItems = items;
    const bought = {};
    function renderShop() {
      const snap = Engine.getHudSnapshot();
      el('shop-ingot-count').textContent = snap ? snap.ingots : ingots;
      const grid = el('shop-grid');
      grid.innerHTML = '';
      items.forEach((r) => {
        const card = document.createElement('div');
        const isSold = !!bought[r.id];
        const canBuy = !isSold && (snap ? snap.ingots : ingots) >= r.price;
        card.className = `draft-card shop-card ${isSold ? 'sold' : canBuy ? '' : 'unaffordable'}`;
        card.style.borderTop = `3px solid ${r.color}`;
        const rSrc = Assets.getSrc(`relic_${r.id}`);
        const rar = r.rarity || 'R';
        card.innerHTML = `
          ${isSold ? '<div class="sold-badge">已售罄</div>' : ''}
          <div class="draft-card-head">
            <div class="draft-icon-box${rar === 'SSR' ? ' ssr-aura' : ''}" style="border-color:${r.color}">${rSrc ? `<img src="${rSrc}" alt="">` : r.icon}</div>
            <div class="draft-head-meta">
              <div class="draft-sub-row"><span class="rarity-tag tag-${rar.toLowerCase()}">${rar}</span><span class="draft-sub">藏品</span></div>
              <div class="draft-title">${r.name}</div>
            </div>
          </div>
          <div class="draft-desc">${r.desc}</div>
          ${getEvoHintForRelic(r.id, snap)}
          <div class="draft-price-pill ${canBuy ? '' : 'dim'}">${isSold ? '已购入' : `◆ ${r.price} 源石锭`}</div>
        `;
        card.onclick = () => {
          if (bought[r.id]) return;
          if (Engine.buyShopRelic(r.id)) {
            Audio.ingot();
            bought[r.id] = true;
            renderShop();
          } else {
            showToast('源石锭不足！', '#ef4444');
          }
        };
        grid.appendChild(card);
      });
    }
    currentShopRefresh = renderShop;
    renderShop();
    el('shop-modal').classList.remove('hidden');

    el('btn-shop-heal').onclick = () => {
      if (Engine.buyShopHeal()) {
        Audio.pickup();
        showToast('战地医疗已完成：回复 50% 生命！', '#4ade80');
        renderShop();
      } else {
        showToast('源石锭不足（需要 10 锭）！', '#ef4444');
      }
    };
    el('btn-shop-recruit').onclick = () => {
      const rec = Engine.buyShopRecruit();
      if (rec) {
        Audio.levelUp();
        renderShop();
      } else {
        showToast('源石锭不足（需 16 锭）或编队已全满级！', '#ef4444');
      }
    };
  }

  // ——— 藏品栏已满：新藏品弹窗（替换已有藏品 / 分解换资源） ———
  let overflowState = null;
  let overflowPick = null;

  function renderRelicOverflow() {
    const st = overflowState;
    if (!st) return;
    el('overflow-cap').textContent = `${st.cap}/${st.cap}`;
    const incSrc = Assets.getSrc(`relic_${st.id}`);
    const incDef = D.RELICS[st.id] || {};
    el('overflow-incoming').innerHTML = `
      <div class="draft-icon-box${st.rarity === 'SSR' ? ' ssr-aura' : ''}" style="border-color:${st.color}">${incSrc ? `<img src="${incSrc}" alt="">` : (incDef.icon || '藏')}</div>
      <div>
        <div class="oi-name">新藏品 · ${st.name}<span class="rarity-tag tag-${st.rarity.toLowerCase()}">${st.rarity}</span></div>
        <div class="oi-desc">${st.desc}</div>
      </div>`;
    el('overflow-owned').innerHTML = st.owned.map((rid) => {
      const r = D.RELICS[rid];
      if (!r) return '';
      const src = Assets.getSrc(`relic_${rid}`);
      const locked = r.rarity === 'KEY';
      const sel = overflowPick === rid;
      const effect = locked ? '剧情信物 · 不可替换（仅供收藏）' : (r.desc || '');
      return `<button type="button" class="ov-item${sel ? ' selected' : ''}${locked ? ' locked' : ''}" data-rid="${rid}" title="${r.name}：${r.desc}${locked ? '（信物不可替换）' : ''}">
        <div class="ov-head">
          ${src ? `<img src="${src}" alt="">` : '<span class="ov-icon-fallback">藏</span>'}
          <div class="ov-title"><span class="ov-name">${r.name}</span><span class="ov-rar tag-${(r.rarity || 'R').toLowerCase()}">${r.rarity}</span></div>
        </div>
        <div class="ov-effect">${effect}</div>
      </button>`;
    }).join('');
    Array.prototype.forEach.call(el('overflow-owned').querySelectorAll('.ov-item'), (node) => {
      node.onclick = () => {
        const rid = node.dataset.rid;
        const r = D.RELICS[rid];
        if (rid === overflowPick) {
          overflowPick = null;
        } else if (r && (r.rarity === 'KEY' || rid === 'patriot_emblem')) {
          showToast(`【${r.name}】是信物，不能替换`, '#f87171');
          return;
        } else {
          overflowPick = rid;
        }
        Audio.click();
        renderRelicOverflow();
      };
    });
    const oldName = overflowPick && D.RELICS[overflowPick] ? D.RELICS[overflowPick].name : null;
    // 已选旧藏品时显示新旧效果左右对照；未选时隐藏
    const cmp = el('overflow-compare');
    if (cmp) {
      if (overflowPick && D.RELICS[overflowPick]) {
        const old = D.RELICS[overflowPick];
        const oldSrc = Assets.getSrc(`relic_${overflowPick}`);
        const oldLocked = old.rarity === 'KEY';
        cmp.classList.remove('hidden');
        cmp.innerHTML = `
          <div class="ov-cmp-col ov-cmp-old" style="--cmp:${old.color || '#8d949c'}">
            <div class="ov-cmp-label mono">将被替换下 · ${old.rarity}${oldLocked ? ' · 不可替换' : ''}</div>
            <div class="ov-cmp-title">${oldSrc ? `<img src="${oldSrc}" alt="">` : ''}<b>${old.name}</b></div>
            <div class="ov-cmp-desc">${old.desc}</div>
          </div>
          <div class="ov-cmp-vs mono">VS</div>
          <div class="ov-cmp-col ov-cmp-new" style="--cmp:${st.color}">
            <div class="ov-cmp-label mono">新藏品将入栏 · ${st.rarity}</div>
            <div class="ov-cmp-title">${incSrc ? `<img src="${incSrc}" alt="">` : ''}<b>${st.name}</b></div>
            <div class="ov-cmp-desc">${st.desc}</div>
          </div>`;
      } else {
        cmp.classList.add('hidden');
        cmp.innerHTML = '';
      }
    }
    el('overflow-sel-note').textContent = oldName
      ? `将用【${st.name}】替换【${oldName}】（【${oldName}】获得时的面板加成会一并撤销）`
      : '尚未选择要替换的藏品（也可以直接分解新藏品）';
    const repBtn = el('btn-overflow-replace');
    repBtn.disabled = !overflowPick;
    repBtn.textContent = oldName ? `替换【${oldName}】` : '替换所选藏品';
    el('btn-overflow-dismantle').textContent = `分解新藏品（+${st.disIngots} 源石锭 · 回复 12% 生命）`;
  }

  function showRelicOverflowModal() {
    const st = Engine.getRelicOverflowState();
    if (!st) return;
    overflowState = st;
    overflowPick = null;
    renderRelicOverflow();
    el('relic-overflow-modal').classList.remove('hidden');
  }

  function resolveOverflowDecision(decision) {
    // 先收起弹窗再调引擎：否则引擎收尾时的 resumeAfterModal 会被本弹窗自己挡住，导致战斗一直暂停
    el('relic-overflow-modal').classList.add('hidden');
    const res = Engine.resolveRelicOverflow(decision);
    overflowPick = null;
    if (!res) {
      if (overflowState) el('relic-overflow-modal').classList.remove('hidden');
      return;
    }
    if (res.next) {
      overflowState = Engine.getRelicOverflowState();
      renderRelicOverflow();
      el('relic-overflow-modal').classList.remove('hidden');
    } else {
      overflowState = null;
      if (currentShopRefresh && !el('shop-modal').classList.contains('hidden')) currentShopRefresh();
    }
  }

  // Chest selection state: 5-link chest = pick 2 of 5, 3-link chest = pick 1 of 3
  let chestPayload = null;
  let chestPicks = [];

  function renderChestCards() {
    if (!chestPayload) return;
    const rewards = chestPayload.rewards || [];
    const pickable = (chestPayload.picks || 0) > 0;
    el('chest-rewards').innerHTML = rewards
      .map((r, i) => {
        let iconSrc = null;
        if (r.type === 'evo' || r.type === 'support') iconSrc = r.id ? Assets.getSrc(`op_${r.id}_avatar`) : null;
        else if (r.type === 'relic') iconSrc = r.id ? Assets.getSrc(`relic_${r.id}`) : null;
        else if (r.type === 'ingot') iconSrc = Assets.getSrc('icon_ingot');
        const chosen = chestPicks.indexOf(i) !== -1;
        const ssCls = r.type === 'relic' && r.id && D.RELICS[r.id] && D.RELICS[r.id].rarity === 'SSR' ? ' ssr-aura' : '';
        return `
        <div class="chest-reward-item ${r.type === 'evo' ? 'evo' : ''}${pickable ? ' pickable' : ''}${chosen ? ' picked' : ''}" data-idx="${i}" style="border-left-color:${r.color || '#facc15'}">
          <div class="chest-pick-mark">${chosen ? '✓' : ''}</div>
          <div class="draft-icon-box sm${ssCls}" style="border-color:${r.color || '#facc15'}">${iconSrc ? `<img src="${iconSrc}" alt="">` : (r.type === 'evo' ? '★' : '◈')}</div>
          <div class="chest-reward-text">
            <b>${r.title}</b>
            <span>${r.desc}</span>
          </div>
        </div>`;
      })
      .join('');
    if (pickable) {
      Array.prototype.forEach.call(el('chest-rewards').querySelectorAll('.chest-reward-item'), (node) => {
        node.onclick = () => toggleChestPick(Number(node.dataset.idx));
      });
    }
    updateChestConfirm();
  }

  function toggleChestPick(idx) {
    if (!chestPayload) return;
    const need = chestPayload.picks || 0;
    if (need <= 0) return;
    const at = chestPicks.indexOf(idx);
    if (at !== -1) {
      chestPicks.splice(at, 1);
      Audio.click();
    } else if (chestPicks.length >= need) {
      showToast(`本箱最多挑选 ${need} 项，请先取消其他选项`, '#facc15');
      return;
    } else {
      chestPicks.push(idx);
      Audio.click();
    }
    renderChestCards();
  }

  function updateChestConfirm() {
    if (!chestPayload) return;
    const need = chestPayload.picks || 0;
    const total = (chestPayload.rewards || []).length;
    const btn = el('btn-chest-confirm');
    const hint = el('chest-hint');
    if (need > 0) {
      const left = need - chestPicks.length;
      btn.textContent = left > 0 ? `还需选择 ${left} 项` : '确认领取并继续作战';
      btn.disabled = left > 0;
      if (hint) {
        hint.textContent = `战术补给受限：从 ${total} 项中挑选 ${need} 项收入囊中，其余作废`;
        hint.classList.toggle('done', left === 0);
      }
    } else {
      btn.textContent = '收入囊中并继续作战';
      btn.disabled = false;
      if (hint) {
        hint.textContent = '全部补给已直接入账';
        hint.classList.add('done');
      }
    }
  }

  function showChestModal(payload) {
    chestPayload = payload || { rewards: [] };
    chestPicks = [];
    el('chest-tier').textContent = chestPayload.tierLabel || '罗德岛精英补给箱';
    renderChestCards();
    el('chest-modal').classList.remove('hidden');
  }

  function showResultModal(res) {
    meta.orundum += res.orundumEarned || 0;
    if (res.kills > meta.bestKills) meta.bestKills = res.kills;
    (res.relics || []).forEach((rid) => {
      if (meta.relics.indexOf(rid) === -1) meta.relics.push(rid);
    });
    if (res.victory) {
      if (res.mapId && meta.clearedMaps.indexOf(res.mapId) === -1) meta.clearedMaps.push(res.mapId);
      if (res.defeatedBossId && meta.endings.indexOf(res.defeatedBossId) === -1) meta.endings.push(res.defeatedBossId);
    }
    const newlyUnlocked = [];
    const checkMedal = (id, cond) => {
      if (!cond || meta.medals.indexOf(id) !== -1) return;
      const m = (D.MEDALS || []).find((x) => x.id === id);
      if (!m) return;
      meta.medals.push(id);
      meta.orundum += m.reward;
      newlyUnlocked.push(m);
    };
    checkMedal('first_clear', !!res.victory);
    checkMedal('slayer_500', res.kills >= 500);
    checkMedal('evo_master', !!res.hadEvolution);
    checkMedal('rob_win', !!res.victory && !!res.robbedKannott);
    checkMedal('challenge_clear', !!res.victory && (res.contractCount || 0) >= 3);
    checkMedal('all_maps', meta.clearedMaps.length >= Object.keys(D.MAPS).length);
    checkMedal('patriot_slayer', res.defeatedBossId === 'patriot' || meta.endings.indexOf('patriot') !== -1);
    checkMedal('endless_12m', !!res.endless && res.time >= 720);
    saveMeta();

    const banner = el('res-banner');
    banner.textContent = res.banner;
    banner.className = `result-banner ${res.victory ? '' : 'fail'}`;
    el('res-ending').textContent = res.endingTitle;
    el('res-desc').textContent = res.endingDesc;
    const medalBonus = newlyUnlocked.reduce((s, m) => s + m.reward, 0);
    el('res-orundum').textContent = medalBonus > 0 ? `+${res.orundumEarned} 合成玉（蚀刻章奖励 +${medalBonus}）` : `+${res.orundumEarned} 合成玉`;
    const resMedalsEl = el('res-medals');
    if (resMedalsEl) {
      if (newlyUnlocked.length > 0) {
        resMedalsEl.classList.remove('hidden');
        resMedalsEl.innerHTML = `<div class="res-medals-title mono">MEDALS UNLOCKED // 新解锁蚀刻章</div><div class="res-medal-chips">${newlyUnlocked.map((m) => `<span class="res-medal-chip" style="border-color:${m.color}">${m.icon} ${m.name} (+${m.reward}玉)</span>`).join('')}</div>`;
      } else {
        resMedalsEl.classList.add('hidden');
      }
    }
    el('res-stats').innerHTML = `
      <div class="res-stat"><div class="val">${fmtTime(res.time)}</div><div class="lbl">存活时间</div></div>
      <div class="res-stat"><div class="val">${res.kills}</div><div class="lbl">击破数</div></div>
      <div class="res-stat"><div class="val">Lv.${res.level}</div><div class="lbl">最终等级</div></div>
      <div class="res-stat"><div class="val">${res.ingots}</div><div class="lbl">剩余源石锭</div></div>
      ${res.endless ? `<div class="res-stat"><div class="val">${res.endlessBossCount || 0}</div><div class="lbl">击破无尽头目</div></div>` : ''}
    `;
    const dpsEl = el('res-dps-chart');
    if (dpsEl) {
      const stats = (res.dmgStats || []).slice(0, 7);
      if (stats.length === 0) {
        dpsEl.classList.add('hidden');
      } else {
        dpsEl.classList.remove('hidden');
        const maxDmg = stats[0].dmg || 1;
        const fmtNum = (n) => (n >= 10000 ? `${(n / 10000).toFixed(1)}w` : String(n));
        dpsEl.innerHTML = `<div class="dps-title mono">DAMAGE REPORT // 干员输出占比</div>` + stats.map((st, idx) => `
          <div class="dps-row">
            <div class="dps-name">${idx === 0 ? '<span class="dps-mvp mono">MVP</span>' : ''}<span>${st.name}</span></div>
            <div class="dps-bar-track"><div class="dps-bar-fill" style="width:${Math.max(2, Math.round((st.dmg / maxDmg) * 100))}%;background:${idx === 0 ? '#c89b3c' : st.color}"></div></div>
            <div class="dps-val mono">${fmtNum(st.dmg)} (${st.pct}%)</div>
          </div>
        `).join('');
      }
    }
    el('res-loadout').innerHTML = res.relics
      .map((rid) => {
        const r = D.RELICS[rid];
        if (!r) return '';
        const src = Assets.getSrc(`relic_${rid}`);
        return `<span class="relic-chip${r.rarity === 'SSR' ? ' ssr-item' : ''}" style="border-color:${r.color}" title="${r.desc}">${src ? `<img src="${src}" alt="">` : ''}<span>${r.name}</span></span>`;
      })
      .join('');

    el('btn-result-endless').classList.toggle('hidden', !(res.victory && !res.endless));
    el('result-modal').classList.remove('hidden');
  }

  function renderMetaModal() {
    el('meta-orundum').textContent = meta.orundum;
    const grid = el('meta-upgrades-grid');
    grid.innerHTML = '';
    Object.values(D.META_UPGRADES).forEach((up) => {
      const lv = meta.upgrades[up.id] || 0;
      const maxed = lv >= up.maxLv;
      const cost = up.baseCost + lv * up.costStep;
      let pips = '';
      for (let pi = 0; pi < up.maxLv; pi++) pips += `<i class="${pi < lv ? 'on' : ''}"></i>`;
      const card = document.createElement('div');
      card.className = 'meta-card';
      card.style.borderTop = `3px solid ${up.color}`;
      card.innerHTML = `
        <div class="meta-card-head">
          <span class="meta-card-icon" style="color:${up.color};border-color:${up.color}">${up.icon || '◈'}</span>
          <div class="meta-card-title">${up.name}</div>
        </div>
        <div class="meta-card-desc">${up.desc}</div>
        <div class="meta-pips">${pips}</div>
        <div class="meta-card-lv mono">Lv.${lv} / ${up.maxLv}</div>
        <button class="btn btn-sm ${maxed ? 'btn-outline' : 'btn-primary'}" ${maxed ? 'disabled' : ''}>
          ${maxed ? '已满级' : `强化 · ${cost} 玉`}
        </button>
      `;
      const btn = card.querySelector('button');
      if (!maxed) {
        btn.onclick = () => {
          if (meta.orundum < cost) {
            showToast('合成玉不足！多打几局即可积攒。', '#ef4444');
            return;
          }
          meta.orundum -= cost;
          meta.upgrades[up.id] = lv + 1;
          saveMeta();
          Audio.levelUp();
          renderMetaModal();
          el('header-orundum').textContent = meta.orundum;
        };
      }
      grid.appendChild(card);
    });

    const totalRelics = Object.keys(D.RELICS).length;
    const totalBosses = Object.keys(D.BOSSES).length;
    const endingChips = Object.values(D.BOSSES).map((b) => {
      const got = meta.endings.indexOf(b.id) !== -1;
      return `<span class="hud-chip" style="border-color:${got ? b.color : '#334155'};opacity:${got ? 1 : 0.45}">${got ? '✓ ' : ''}${b.name}</span>`;
    }).join('');

    const medalHtml = (D.MEDALS || []).map((m) => {
      const got = meta.medals.indexOf(m.id) !== -1;
      return `
        <div class="medal-card ${got ? 'unlocked' : ''}">
          <span class="medal-icon" style="color:${got ? m.color : '#7d858e'};border-color:${got ? m.color : 'rgba(232,234,237,0.16)'}">${m.icon}</span>
          <div class="medal-info">
            <div class="medal-name">${m.name}</div>
            <div class="medal-desc">${m.desc}</div>
            <div class="medal-reward mono">${got ? '✓ 已获取' : `+${m.reward} 合成玉`}</div>
          </div>
        </div>`;
    }).join('');

    const relicCodexHtml = Object.values(D.RELICS).map((r) => {
      const got = meta.relics.indexOf(r.id) !== -1;
      const src = got ? Assets.getSrc(`relic_${r.id}`) : null;
      return `<div class="codex-relic-item ${got ? '' : 'locked'}${got && r.rarity === 'SSR' ? ' ssr-item' : ''}" title="${got ? `${r.name}：${r.desc}` : '尚未在作战中发现'}">${got && src ? `<img src="${src}" alt="">` : '<i class="codex-q">?</i>'}<span>${got ? r.name : '未发现'}</span></div>`;
    }).join('');

    const evoCodexHtml = Object.values(D.EVOLUTIONS || {}).map((ev) => {
      const sup = D.SUPPORTS[ev.supportId];
      const rel = D.RELICS[ev.relicId];
      const sSrc = sup ? Assets.getSrc(`op_${ev.supportId}_avatar`) : null;
      const rSrc = rel ? Assets.getSrc(`relic_${ev.relicId}`) : null;
      return `
        <div class="codex-evo-item" style="border-left:3px solid ${ev.color}">
          <div class="codex-evo-icons">
            ${sSrc ? `<img src="${sSrc}" alt="">` : ''}
            <span class="codex-evo-plus">+</span>
            ${rSrc ? `<img src="${rSrc}" alt="">` : ''}
          </div>
          <div class="codex-evo-text">
            <b>${sup ? sup.name : ev.supportId} · ${ev.name}</b>
            <span>精二 +【${rel ? rel.name : ev.relicId}】+ 精英宝箱</span>
          </div>
        </div>`;
    }).join('');

    const bondCodexHtml = Object.values(D.BONDS || {}).map((b) => {
      const kindLabel = b.kind === 'core' ? '核心盟约' : '附加盟约';
      const tags = b.rule === 'solo' ? ' · 唯一生效' : b.auto === 'elite' ? ' · 精二/觉醒自动计数' : '';
      const lines = b.tiers.map((t) => `<p>${b.tiers.length > 1 ? `${t.need}${b.rule === 'solo' ? ' 名' : ' 人'}：` : ''}${t.text}</p>`).join('');
      return `<div class="codex-bond-item" style="--bond:${b.color}"><span class="codex-bond-icon">${b.icon}</span><div class="codex-bond-text"><b>${b.name}<span>${kindLabel}${tags}</span></b><p style="color:#7d858e">${b.desc}</p>${lines}</div></div>`;
    }).join('');

    el('meta-archive-body').innerHTML = `
      <div class="archive-stats">
        <div class="res-stat"><div class="val">${meta.clearedMaps.length} / ${Object.keys(D.MAPS).length}</div><div class="lbl">已通关地图</div></div>
        <div class="res-stat"><div class="val">${meta.endings.length} / ${totalBosses}</div><div class="lbl">解锁结局</div></div>
        <div class="res-stat"><div class="val">${meta.relics.length} / ${totalRelics}</div><div class="lbl">发现藏品</div></div>
        <div class="res-stat"><div class="val">${meta.medals.length} / ${(D.MEDALS || []).length}</div><div class="lbl">蚀刻章</div></div>
      </div>
      <div class="archive-endings">${endingChips}</div>
      <div class="codex-section-title mono">COVENANT CODEX // 阵容羁绊图鉴（${Object.keys(D.BONDS || {}).length} 项 · 核心盟约按阵营、附加盟约按职能）</div>
      <div class="codex-bond-grid">${bondCodexHtml}</div>
      <div class="codex-section-title mono">PRTS MEDALS // 蚀刻章陈列</div>
      <div class="medal-grid">${medalHtml}</div>
      <div class="codex-section-title mono">RELIC CODEX // 战略藏品图鉴（${meta.relics.length} / ${totalRelics}）</div>
      <div class="codex-relic-grid">${relicCodexHtml}</div>
      <div class="codex-section-title mono">MODULE EVOLUTION // 模组觉醒配方（${Object.keys(D.EVOLUTIONS || {}).length} 套）</div>
      <div class="codex-evo-grid">${evoCodexHtml}</div>
    `;
  }

  function renderAssetWorkshop() {
    const slots = [];
    Object.values(D.LEADS).forEach((ld) => {
      slots.push({ key: `op_${ld.id}_avatar`, label: ld.name, sub: '头像/选人卡', icon: ld.icon });
      slots.push({ key: `op_${ld.id}_cutin`, label: ld.name, sub: '大招 Cut-in', icon: ld.icon });
      slots.push({ key: `op_${ld.id}_sprite`, label: ld.name, sub: '战场圆形图', icon: ld.icon });
    });
    Object.values(D.SUPPORTS).forEach((s) => {
      slots.push({ key: `op_${s.id}_avatar`, label: s.name, sub: '支援头像/战场', icon: s.icon });
    });
    Object.values(D.BOSSES).forEach((b) => {
      slots.push({ key: `boss_${b.id}`, label: b.name, sub: 'Boss 图标', icon: b.icon });
    });
    Object.values(D.MAPS).forEach((m) => {
      slots.push({ key: `map_${m.id}`, label: m.tag, sub: '地图背景', icon: '图' });
    });

    const grid = el('asset-grid');
    grid.innerHTML = '';
    slots.forEach((sl) => {
      const src = Assets.getSrc(sl.key);
      const item = document.createElement('div');
      item.className = 'asset-item';
      item.innerHTML = `
        <div class="asset-thumb">${src ? `<img src="${src}" alt="">` : sl.icon}</div>
        <div class="asset-name">${sl.label}</div>
        <div class="asset-sub">${sl.sub}</div>
      `;
      item.onclick = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = () => {
          const file = input.files && input.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            Assets.setCustomImage(sl.key, reader.result);
            showToast(`已替换素材：${sl.label} (${sl.sub})`, '#9ab3c2');
            setTimeout(() => {
              renderAssetWorkshop();
              renderPrep();
            }, 120);
          };
          reader.readAsDataURL(file);
        };
        input.click();
      };
      grid.appendChild(item);
    });
  }

  function startRun() {
    Audio.click();
    if (isTouchUI) enterFullscreenLandscape(false);
    isPaused = false;
    inBattle = true;
    document.documentElement.classList.add('in-battle');
    document.body.classList.add('in-battle');
    rotateDismissed = false;
    el('prep-screen').classList.add('hidden');
    el('result-modal').classList.add('hidden');
    el('pause-modal').classList.add('hidden');
    el('hud').classList.remove('hidden');
    checkOrientationGuard();
    Engine.startRun(selectedMapId, selectedLeadId, {
      squadId: selectedSquadId,
      contracts: selectedContracts.slice(),
      meta: meta.upgrades
    });
  }

  function returnHome() {
    Audio.click();
    inBattle = false;
    document.documentElement.classList.remove('in-battle');
    document.body.classList.remove('in-battle');
    el('rotate-overlay').classList.add('hidden');
    Engine.clearRunSnapshot();
    Engine.stopRun();
    el('hud').classList.add('hidden');
    el('pause-modal').classList.add('hidden');
    el('result-modal').classList.add('hidden');
    el('prep-screen').classList.remove('hidden');
    showPrepStep('title');
  }

  function renderSettingsBuild() {
    const box = el('settings-build');
    if (!box) return;
    const snap = Engine.getHudSnapshot();
    if (!snap) {
      box.innerHTML = '';
      return;
    }
    const maxSup = snap.maxSupports || 3;
    const opsHtml = snap.supports.length > 0
      ? snap.supports.map((s) => {
          const sd = D.SUPPORTS[s.id];
          if (!sd) return '';
          const src = Assets.getSrc(`op_${s.id}_avatar`);
          return `<span class="build-op-chip ${s.evolved ? 'evo' : ''}">${src ? `<img src="${src}" alt="">` : ''}<b>${sd.name}</b><span class="mono">${s.evolved ? '觉醒' : s.level >= 5 ? '精二' : `Lv.${s.level}`}</span></span>`;
        }).join('')
      : '<span class="build-empty">尚未招募支援干员</span>';

    const relicsHtml = snap.relics.length > 0
      ? snap.relics.map((rid) => {
          const r = D.RELICS[rid];
          if (!r) return '';
          const src = Assets.getSrc(`relic_${rid}`);
          return `<div class="build-relic-row${r.rarity === 'SSR' ? ' ssr-item' : ''}" style="border-left-color:${r.color}">${src ? `<img src="${src}" alt="">` : ''}<div class="build-relic-meta"><b>${r.name}</b><span>${r.desc}</span></div></div>`;
        }).join('')
      : '<span class="build-empty">尚未获得战略藏品</span>';

    // 觉醒进度：已精二（或 4 级待升精二）但还没拿到对应藏品的支援干员
    const evoHints = snap.supports
      .map((s) => {
        const sd = D.SUPPORTS[s.id];
        if (!sd || !sd.evoRelic || !D.RELICS[sd.evoRelic]) return null;
        if (s.level < 4) return null;
        if (snap.relics.indexOf(sd.evoRelic) !== -1) return null;
        const ready = s.level >= 5;
        return `<div class="evo-track-row ${ready ? 'ready' : ''}">★ <b>${sd.name}</b> 距觉醒还差【${D.RELICS[sd.evoRelic].name}】${ready ? '（升级卡池已加权）' : '（先升到精二）'}</div>`;
      })
      .filter(Boolean)
      .join('');

    const contractHtml = snap.contracts && snap.contracts.length
      ? snap.contracts.slice(0, 10).map((c) => `<span class="chip-chip" style="border-color:${c.color};color:${c.color}" title="${c.desc}">${c.name}</span>`).join('') +
        (snap.contracts.length > 10 ? `<span class="chip-chip" style="border-color:#6d747c;color:#9aa1a9">+${snap.contracts.length - 10} 条</span>` : '')
      : '<span class="build-empty">未签危机合约</span>';

    const bondsHtml = (snap.bonds || []).map((b) => {
      const active = b.tier > 0;
      const rom = b.tier === 1 ? 'Ⅰ' : b.tier === 2 ? 'Ⅱ' : b.tier >= 3 ? 'Ⅲ' : '';
      const curText = active ? ((b.tiers[b.tier - 1] && b.tiers[b.tier - 1].text) || '') : '';
      const firstText = (b.tiers[0] && b.tiers[0].text) || '';
      const countLabel = b.rule === 'solo' ? `${b.count}/1` : (b.nextNeed != null ? `${b.count}/${b.nextNeed}` : `${b.count}`);
      let line;
      if (active) {
        line = curText + (b.nextNeed != null && b.rule !== 'solo' ? `（下一档 ${b.nextNeed} 人）` : '');
      } else if (b.rule === 'solo') {
        line = b.count > 1 ? `多名独行干员互相排斥，仅可编入 1 名` : `未激活：${firstText}`;
      } else {
        line = `未激活（需 ${b.nextNeed || '?'} 人）：${firstText}`;
      }
      return `<div class="build-bond-row ${active ? 'active' : ''}" style="--bond:${b.color}" title="${b.desc}"><span class="build-bond-icon" style="border-color:${active ? b.color : '#3a4048'};color:${active ? b.color : '#7d858e'}">${b.icon}</span><div class="build-bond-meta"><b>${b.name}${active && rom ? ` <em>${rom}</em>` : ''}</b><span>${line}</span></div><span class="build-bond-count mono" style="color:${active ? b.color : '#7d858e'}">${countLabel}</span></div>`;
    }).join('');

    box.innerHTML = `
      <div class="build-sub-head mono">SQUAD DOCTRINE // 开局分队${snap.squadName ? `（${snap.squadName}）` : ''}</div>
      <div class="build-contract-row">${contractHtml}</div>
      <div class="build-sub-head mono">COVENANTS // 阵容羁绊（已激活 ${(snap.bonds || []).filter((b) => b.tier > 0).length} 项）</div>
      <div class="build-bond-list">${bondsHtml}</div>
      <div class="build-sub-head mono">CURRENT SQUAD // 支援编队（${snap.supports.length} / ${maxSup}）</div>
      <div class="build-op-list">${opsHtml}</div>
      ${evoHints ? `<div class="build-sub-head mono">MODULE AWAKENING // 觉醒进度</div><div class="evo-track-list">${evoHints}</div>` : ''}
      <div class="build-sub-head mono">OWNED RELICS // 已持有藏品（${snap.relics.length}${snap.relicCap ? ` / ${snap.relicCap}` : ''}）</div>
      <div class="build-relic-list">${relicsHtml}</div>
    `;
  }

  function togglePause() {
    if (!inBattle) return;
    // Single source of truth for "blocking modal" ids lives in the engine.
    // pause-modal 自己不算阻塞：否则按 Esc 或点「继续行动」都会被自己挡住，永远关不掉。
    const blocking = (Engine.getBlockingModalIds && Engine.getBlockingModalIds()) || ['levelup-modal', 'shop-modal', 'encounter-modal', 'chest-modal', 'result-modal'];
    if (blocking.some((id) => {
      if (id === 'pause-modal') return false;
      const node = el(id);
      return node && !node.classList.contains('hidden');
    })) {
      return;
    }
    isPaused = !isPaused;
    Engine.setPaused(isPaused);
    if (isPaused) {
      renderSettingsBuild();
      const snap = Engine.getHudSnapshot();
      const isEndless = !!(snap && snap.endless);
      el('endless-settle-bar').classList.toggle('hidden', !isEndless);
      // 无尽模式下不允许无结算直接退出：把「返回部署界面」换成顶部的「结算并退出无尽模式」
      el('btn-restart-pause').classList.toggle('hidden', isEndless);
    }
    el('pause-modal').classList.toggle('hidden', !isPaused);
  }

  // ——— 弹窗键盘操作：WASD/方向键选择 · 空格确认 · R 重抽 ———
  const KBD_MODALS = ['relic-overflow-modal', 'levelup-modal', 'chest-modal', 'encounter-modal', 'shop-modal', 'result-modal', 'pause-modal'];
  const KBD_HINTS = {
    'relic-overflow-modal': 'WASD / ↑↓ 选旧藏品 · 空格 选中 · 再按一次换件/分解',
    'levelup-modal': 'WASD / ↑↓ 选择 · 空格 确认 · R 重抽',
    'chest-modal': 'WASD / ↑↓ 选择 · 空格 选择/确认',
    'encounter-modal': 'WASD / ↑↓ 选择 · 空格 确认',
    'shop-modal': 'WASD / ←→ 选藏品 · 空格 购买',
    'result-modal': 'WASD / ↑↓ 选择 · 空格 确认',
    'pause-modal': 'S/W 切换设置项 · A/D 调音量 · 空格 切换 · Esc 继续行动'
  };
  let kbdModal = null;
  let kbdIdx = 0;
  let kbdLastNode = null;

  const kbdVisible = (n) => !!n && n.getClientRects().length > 0 && !n.closest('.hidden');

  function kbdListFor(modal) {
    if (!modal) return [];
    if (modal.id === 'pause-modal') {
      const nodes = modal.querySelectorAll('.setting-row, #settings-build button, .modal-actions-col button');
      return Array.prototype.filter.call(nodes, kbdVisible);
    }
    const nodes = modal.querySelectorAll('button:not([disabled]), .draft-card, .chest-reward-item.pickable, .enc-btn');
    // 重抽按钮不参与方向键导航（R 键专门负责），避免 WASD 默认停在它上面
    return Array.prototype.filter.call(nodes, (n) => kbdVisible(n) && n.id !== 'btn-levelup-reroll');
  }

  function kbdClear() {
    if (kbdLastNode) kbdLastNode.classList.remove('kbd-focus');
    kbdLastNode = null;
  }

  function kbdApply(list, idx) {
    if (!list.length) { kbdClear(); return; }
    const node = list[Math.max(0, Math.min(list.length - 1, idx))];
    if (node !== kbdLastNode) {
      kbdClear();
      kbdLastNode = node;
      node.classList.add('kbd-focus');
    }
    if (node.scrollIntoView) node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function kbdInjectHint(modal) {
    if (!modal || modal.dataset.kbdHint === '1') return;
    const card = modal.querySelector('.modal-card') || modal;
    const tip = KBD_HINTS[modal.id];
    if (!card || !tip) return;
    const hint = document.createElement('div');
    hint.className = 'kbd-hint mono';
    hint.textContent = `⌨ ${tip}`;
    card.appendChild(hint);
    modal.dataset.kbdHint = '1';
  }

  function kbdTarget(node) {
    if (!node) return null;
    if (node.classList.contains('setting-row')) {
      const btn = node.querySelector('.setting-action');
      return btn || null;
    }
    return node;
  }

  function kbdActiveModal() {
    for (let i = 0; i < KBD_MODALS.length; i++) {
      const node = el(KBD_MODALS[i]);
      if (node && !node.classList.contains('hidden')) return node;
    }
    return null;
  }

  function kbdSync() {
    if (!inBattle) { kbdModal = null; kbdClear(); return; }
    const open = kbdActiveModal();
    if (!open) {
      if (kbdModal) { kbdModal = null; kbdIdx = 0; kbdClear(); }
      return;
    }
    if (open !== kbdModal) {
      kbdModal = open;
      kbdIdx = 0;
      kbdInjectHint(open);
    }
    const list = kbdListFor(open);
    if (list.length && (!kbdLastNode || !kbdLastNode.isConnected || list.indexOf(kbdLastNode) === -1)) {
      kbdApply(list, kbdIdx);
    }
  }

  function kbdAdjustSlider(node, delta) {
    const input = node && node.querySelector('input[type="range"]');
    if (!input) return false;
    const min = Number(input.min || 0);
    const max = Number(input.max || 100);
    const next = Math.max(min, Math.min(max, Number(input.value) + delta));
    input.value = String(next);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    Audio.click();
    return true;
  }

  function kbdHandleKey(e) {
    if (!inBattle) return false;
    const modal = kbdActiveModal();
    if (!modal) return false;
    const code = e.code;
    const navPrev = code === 'KeyW' || code === 'ArrowUp' || code === 'KeyA' || code === 'ArrowLeft';
    const navNext = code === 'KeyS' || code === 'ArrowDown' || code === 'KeyD' || code === 'ArrowRight';
    const confirm = code === 'Space' || code === 'Enter' || code === 'NumpadEnter';
    const isLeft = code === 'KeyA' || code === 'ArrowLeft';
    const isRight = code === 'KeyD' || code === 'ArrowRight';
    const list = kbdListFor(modal);
    if (!list.length && !confirm) return false;

    // 音量滑杆：A/D 直接微调
    if ((isLeft || isRight) && list.length) {
      const cur = list[Math.max(0, Math.min(list.length - 1, kbdIdx))];
      if (kbdAdjustSlider(cur, isLeft ? -5 : 5)) { e.preventDefault(); e.stopPropagation(); return true; }
    }
    if (navPrev || navNext) {
      const step = navPrev ? -1 : 1;
      kbdIdx = (kbdIdx + step + list.length) % list.length;
      kbdApply(list, kbdIdx);
      e.preventDefault();
      e.stopPropagation();
      return true;
    }
    if (confirm) {
      if (e.repeat) { e.preventDefault(); e.stopPropagation(); return true; }
      const node = list[Math.max(0, Math.min(list.length - 1, kbdIdx))] || list[0];
      const target = kbdTarget(node);
      if (target && target.click) {
        e.preventDefault();
        e.stopPropagation();
        target.click();
        return true;
      }
      return false;
    }
    if (code === 'KeyR') {
      const reroll = el('btn-levelup-reroll');
      if (modal.id === 'levelup-modal' && reroll) {
        e.preventDefault();
        e.stopPropagation();
        kbdIdx = 0;
        kbdClear();
        reroll.click();
        return true;
      }
      return false;
    }
    // 弹窗打开时把移动键吃掉，避免 WASD 被当成位移
    if (code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD') {
      e.preventDefault();
      e.stopPropagation();
      return true;
    }
    return false;
  }

  document.addEventListener('keydown', kbdHandleKey, true);
  setInterval(kbdSync, 180);

  // Boot
  Assets.init();
  Engine.init(el('game-canvas'), {
    onHudUpdate: updateHud,
    onToast: showToast,
    onBossWarning: showBossWarning,
    onSkillCutin: showSkillCutin,
    onEvoCutin: showEvoCutin,
    onLevelUp: showLevelUpModal,
    onEncounter: showEncounterModal,
    onShop: showShopModal,
    onChestOpen: showChestModal,
    onRelicOverflow: showRelicOverflowModal,
    onGameOver: showResultModal,
    onTogglePause: togglePause,
    onTouchDetected: () => {
      if (!isTouchUI) setTouchMode(true);
      else checkOrientationGuard();
    },
    onMouseModeChange: (m) => {
      el('btn-mouse-toggle').textContent = m ? '鼠标跟随' : '键盘 WASD';
      showToast(m ? '已开启鼠标跟随移动' : '已切换为键盘移动', '#9ab3c2');
    }
  });

  setTouchMode(isTouchUI);

  const PC_KEYS = new Set([
    'KeyW', 'KeyA', 'KeyS', 'KeyD',
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    'Space', 'ShiftLeft', 'ShiftRight'
  ]);
  window.addEventListener('keydown', (e) => {
    if (inBattle && isTouchUI && PC_KEYS.has(e.code)) {
      setTouchMode(false);
    }
  });
  window.addEventListener('resize', checkOrientationGuard);
  window.addEventListener('orientationchange', checkOrientationGuard);
  // Boot gate: 素材没同步完之前用启动页遮住，避免露出旧的像素小人和 Q 版 PNG 互相切换
  let bootGateClosed = false;
  function closeBootGate() {
    if (bootGateClosed) return;
    bootGateClosed = true;
    const gate = el('boot-gate');
    if (!gate) return;
    gate.classList.add('closing');
    setTimeout(() => gate.classList.add('hidden'), 460);
  }
  function updatePreloadStatus() {
    const statusEl = el('ak-status-text');
    if (!statusEl || !Assets.getPreloadProgress) return;
    const pr = Assets.getPreloadProgress();
    const gateStatus = el('boot-gate-status');
    const gateFill = el('boot-gate-fill');
    if (pr.total > 0 && !pr.done) {
      statusEl.textContent = `PRTS 资源同步中 (${pr.loaded}/${pr.total})`;
      if (gateStatus) gateStatus.textContent = `资源同步中 ${pr.loaded} / ${pr.total}`;
      if (gateFill) gateFill.style.width = `${Math.round((pr.loaded / pr.total) * 100)}%`;
    } else {
      statusEl.textContent = 'PRTS TERMINAL v0.5 // SIGNAL STABLE';
      if (gateStatus) gateStatus.textContent = '资源同步完成';
      if (gateFill) gateFill.style.width = '100%';
      closeBootGate();
    }
  }
  updatePreloadStatus();
  // 兜底：个别环境图片事件可能不触发，最多挡 6 秒就放行
  setTimeout(closeBootGate, 6000);
  window.addEventListener('ark-asset-updated', () => {
    updatePreloadStatus();
    if (!el('prep-screen').classList.contains('hidden')) renderPrep();
  });

  // Step navigation & fullscreen buttons
  el('btn-enter-prep').onclick = () => {
    Audio.click();
    enterFullscreenLandscape(false);
    showPrepStep('lead');
  };
  const resumeRunBtn = el('btn-resume-run');
  if (resumeRunBtn) {
    resumeRunBtn.onclick = () => {
      Audio.click();
      if (isTouchUI) enterFullscreenLandscape(false);
      isPaused = false;
      inBattle = true;
      document.documentElement.classList.add('in-battle');
      document.body.classList.add('in-battle');
      rotateDismissed = false;
      el('prep-screen').classList.add('hidden');
      el('result-modal').classList.add('hidden');
      el('pause-modal').classList.add('hidden');
      el('hud').classList.remove('hidden');
      checkOrientationGuard();
      if (!Engine.resumeSavedRun()) {
        returnHome();
        showToast('未找到有效断点进度，请重新开始行动。', '#c94a44');
      }
    };
  }
  el('btn-back-title').onclick = () => {
    Audio.click();
    showPrepStep('title');
  };
  el('btn-to-map').onclick = () => {
    Audio.click();
    showPrepStep('map');
  };
  el('btn-back-lead').onclick = () => {
    Audio.click();
    showPrepStep('lead');
  };
  el('btn-fullscreen-title').onclick = () => {
    Audio.click();
    enterFullscreenLandscape(true);
  };
  el('btn-fullscreen-hud').onclick = () => {
    Audio.click();
    enterFullscreenLandscape(true);
  };
  el('btn-force-landscape').onclick = () => {
    enterFullscreenLandscape(true);
    setTimeout(checkOrientationGuard, 300);
  };
  el('btn-dismiss-rotate').onclick = () => {
    rotateDismissed = true;
    el('rotate-overlay').classList.add('hidden');
  };

  // Wire gameplay buttons
  el('btn-start-run').onclick = startRun;
  el('btn-open-meta').onclick = () => {
    Audio.click();
    renderMetaModal();
    el('meta-modal').classList.remove('hidden');
  };
  el('btn-meta-export').onclick = () => {
    try {
      const code = encodeSaveCode(meta);
      Audio.click();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(() => {
          showToast('存档码已复制到剪贴板！可在其他设备「导入存档」恢复进度。', '#c89b3c');
        }).catch(() => {
          window.prompt('复制下面的存档码（以 ARK1: 开头）：', code);
        });
      } else {
        window.prompt('复制下面的存档码（以 ARK1: 开头）：', code);
      }
    } catch (e) {
      showToast('导出存档失败，请稍后重试。', '#c94a44');
    }
  };
  el('btn-meta-import').onclick = () => {
    const raw = window.prompt('粘贴之前导出的存档码（以 ARK1: 开头）：');
    if (raw == null || !raw.trim()) return;
    try {
      const next = decodeSaveCode(raw);
      meta = next;
      saveMeta();
      Audio.levelUp();
      renderMetaModal();
      el('header-orundum').textContent = meta.orundum;
      showToast(`存档导入成功！合成玉：${meta.orundum}，蚀刻章：${meta.medals.length}`, '#4fa372');
    } catch (e) {
      showToast('存档码无效或已损坏（需以 ARK1: 开头）。', '#c94a44');
    }
  };
  el('btn-meta-reset').onclick = () => {
    let refund = 0;
    Object.values(D.META_UPGRADES).forEach((up) => {
      const lv = meta.upgrades[up.id] || 0;
      for (let i = 0; i < lv; i++) refund += up.baseCost + i * up.costStep;
      meta.upgrades[up.id] = 0;
    });
    if (refund <= 0) {
      showToast('当前没有可返还的后勤强化。', '#9ab3c2');
      return;
    }
    meta.orundum += refund;
    saveMeta();
    Audio.click();
    renderMetaModal();
    el('header-orundum').textContent = meta.orundum;
    showToast(`已重置全部后勤强化，全额返还 ${refund} 合成玉！`, '#c89b3c');
  };
  el('btn-meta-close').onclick = () => {
    Audio.click();
    el('meta-modal').classList.add('hidden');
  };
  el('btn-open-assets').onclick = () => {
    Audio.click();
    renderAssetWorkshop();
    el('asset-modal').classList.remove('hidden');
  };
  el('btn-asset-close').onclick = () => {
    Audio.click();
    el('asset-modal').classList.add('hidden');
  };
  el('btn-asset-reset').onclick = () => {
    Assets.clearAllCustom();
    renderAssetWorkshop();
    renderPrep();
    showToast('已清空自定义上传素材', '#c89b3c');
  };
  el('btn-touch-ctrl').onclick = () => {
    Audio.click();
    const idx = TOUCH_CTRL_ORDER.indexOf(touchCtrlMode);
    const next = TOUCH_CTRL_ORDER[(idx + 1) % TOUCH_CTRL_ORDER.length];
    applyTouchCtrlMode(next, true);
  };
  el('btn-mouse-toggle').onclick = () => Engine.toggleMouseFollow();
  let autoSkillOn = false;
  try { autoSkillOn = localStorage.getItem('ark_auto_skill_v1') === '1'; } catch (e) {}
  if (Engine.setAutoSkill) Engine.setAutoSkill(autoSkillOn);
  const autoSkillBtn = el('btn-auto-skill');
  if (autoSkillBtn) {
    autoSkillBtn.textContent = autoSkillOn ? '已开启' : '已关闭';
    autoSkillBtn.onclick = () => {
      autoSkillOn = !autoSkillOn;
      try { localStorage.setItem('ark_auto_skill_v1', autoSkillOn ? '1' : '0'); } catch (e) {}
      if (Engine.setAutoSkill) Engine.setAutoSkill(autoSkillOn);
      autoSkillBtn.textContent = autoSkillOn ? '已开启' : '已关闭';
      Audio.click();
      showToast(autoSkillOn ? '已开启 SP 满自动释放大招' : '已关闭自动释放大招', '#c89b3c');
    };
  }
  let liteFxOn = false;
  try { liteFxOn = localStorage.getItem('ark_lite_fx_v1') === '1'; } catch (e) {}
  if (Engine.setLiteMode) Engine.setLiteMode(liteFxOn);
  const liteFxBtn = el('btn-lite-fx');
  if (liteFxBtn) {
    liteFxBtn.textContent = liteFxOn ? '已开启' : '已关闭';
    liteFxBtn.onclick = () => {
      liteFxOn = !liteFxOn;
      try { localStorage.setItem('ark_lite_fx_v1', liteFxOn ? '1' : '0'); } catch (e) {}
      if (Engine.setLiteMode) Engine.setLiteMode(liteFxOn);
      liteFxBtn.textContent = liteFxOn ? '已开启' : '已关闭';
      Audio.click();
      showToast(liteFxOn ? '已开启精简特效（隐藏普通飘字，更流畅）' : '已恢复完整特效', '#9ab3c2');
    };
  }
  // Render quality: auto (dynamic resolution) / sharp / fast
  const QUALITY_ORDER = ['auto', 'sharp', 'fast'];
  const QUALITY_LABEL = { auto: '自动（动态降采样）', sharp: '优先清晰', fast: '优先流畅' };
  let qualityMode = 'auto';
  try { qualityMode = localStorage.getItem('ark_quality_v1') || 'auto'; } catch (e) {}
  if (QUALITY_ORDER.indexOf(qualityMode) === -1) qualityMode = 'auto';
  if (Engine.setRenderQuality) Engine.setRenderQuality(qualityMode);
  const qualityBtn = el('btn-render-quality');
  if (qualityBtn) {
    const syncQualityLabel = () => {
      qualityBtn.textContent = QUALITY_LABEL[qualityMode] || '自动';
    };
    syncQualityLabel();
    qualityBtn.onclick = () => {
      const idx = QUALITY_ORDER.indexOf(qualityMode);
      qualityMode = QUALITY_ORDER[(idx + 1) % QUALITY_ORDER.length];
      try { localStorage.setItem('ark_quality_v1', qualityMode); } catch (e) {}
      if (Engine.setRenderQuality) Engine.setRenderQuality(qualityMode);
      syncQualityLabel();
      Audio.click();
      const stats = Engine.getPerfStats ? Engine.getPerfStats() : null;
      const px = stats ? Math.round((stats.pixels || 0) / 1e4) / 100 : 0;
      showToast(`画质：${QUALITY_LABEL[qualityMode]}（画布约 ${px} 百万像素）`, '#22d3ee');
    };
  }
  // Frame-rate cap: the one lever that cuts every per-frame cost at once, which matters
  // most on very large windows where the browser's full-screen composite dominates.
  const CAP_ORDER = [0, 60, 45, 30];
  let fpsCap = 0;
  try { fpsCap = Number(localStorage.getItem('ark_fpscap_v1') || 0); } catch (e) {}
  if (CAP_ORDER.indexOf(fpsCap) === -1) fpsCap = 0;
  if (Engine.setFpsCap) Engine.setFpsCap(fpsCap);
  const capBtn = el('btn-fps-cap');
  if (capBtn) {
    const syncCapLabel = () => {
      capBtn.textContent = fpsCap === 0 ? '不限制' : `${fpsCap} FPS`;
    };
    syncCapLabel();
    capBtn.onclick = () => {
      const idx = CAP_ORDER.indexOf(fpsCap);
      fpsCap = CAP_ORDER[(idx + 1) % CAP_ORDER.length];
      try { localStorage.setItem('ark_fpscap_v1', String(fpsCap)); } catch (e) {}
      if (Engine.setFpsCap) Engine.setFpsCap(fpsCap);
      syncCapLabel();
      Audio.click();
      showToast(
        fpsCap === 0 ? '帧率上限：不限制（自动画质生效）' : `帧率上限：${fpsCap} FPS（自动降采样暂停）`,
        '#22d3ee'
      );
    };
  }
  let showFps = false;
  try { showFps = localStorage.getItem('ark_show_fps_v1') === '1'; } catch (e) {}
  const fpsBtn = el('btn-show-fps');
  const perfBadge = el('perf-badge');
  const syncFpsBadge = () => {
    if (perfBadge) perfBadge.classList.toggle('hidden', !showFps);
    if (fpsBtn) fpsBtn.textContent = showFps ? '显示中' : '已关闭';
  };
  syncFpsBadge();
  if (fpsBtn) {
    fpsBtn.onclick = () => {
      showFps = !showFps;
      try { localStorage.setItem('ark_show_fps_v1', showFps ? '1' : '0'); } catch (e) {}
      syncFpsBadge();
      Audio.click();
    };
  }
  if (perfBadge) perfBadge.classList.toggle('hidden', !showFps);
  el('btn-mute').onclick = () => {
    const m = Audio.toggleMute();
    el('btn-mute').textContent = m ? '🔇 已静音' : '🔊 已开启';
  };
  const bgmSlider = el('slider-bgm');
  const sfxSlider = el('slider-sfx');
  if (bgmSlider && Audio.getBgmVolume) {
    const initBgm = Math.round(Audio.getBgmVolume() * 100);
    bgmSlider.value = String(initBgm);
    el('lbl-bgm-vol').textContent = `${initBgm}%`;
    bgmSlider.oninput = () => {
      const v = Number(bgmSlider.value);
      el('lbl-bgm-vol').textContent = `${v}%`;
      Audio.setBgmVolume(v / 100);
    };
  }
  if (sfxSlider && Audio.getSfxVolume) {
    const initSfx = Math.round(Audio.getSfxVolume() * 100);
    sfxSlider.value = String(initSfx);
    el('lbl-sfx-vol').textContent = `${initSfx}%`;
    sfxSlider.oninput = () => {
      const v = Number(sfxSlider.value);
      el('lbl-sfx-vol').textContent = `${v}%`;
      Audio.setSfxVolume(v / 100);
    };
  }
  el('btn-settings').onclick = togglePause;
  el('btn-resume').onclick = togglePause;
  el('btn-restart-pause').onclick = returnHome;
  el('btn-cast-skill').onclick = () => Engine.tryCastSkill();
  el('dash-btn').onclick = () => Engine.tryDash();
  el('touch-skill-btn').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    Engine.tryCastSkill();
  });
  el('touch-dash-btn').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    Engine.tryDash();
  });
  el('btn-shop-close').onclick = () => {
    Audio.click();
    el('shop-modal').classList.add('hidden');
    Engine.closeShop();
  };
  el('btn-shop-rob').onclick = () => {
    el('shop-modal').classList.add('hidden');
    Engine.robKannott(currentShopItems);
  };
  el('btn-chest-confirm').onclick = () => {
    const need = chestPayload ? chestPayload.picks || 0 : 0;
    if (need > 0 && chestPicks.length < need) {
      showToast(`还需选择 ${need - chestPicks.length} 项补给`, '#facc15');
      return;
    }
    Audio.click();
    const picked = chestPicks.slice();
    el('chest-modal').classList.add('hidden');
    chestPayload = null;
    chestPicks = [];
    if (need > 0) Engine.applyChestPicks(picked);
    Engine.closeChest();
  };
  el('btn-overflow-replace').onclick = () => {
    if (!overflowPick) return;
    Audio.click();
    resolveOverflowDecision({ action: 'replace', replaceId: overflowPick });
  };
  el('btn-overflow-dismantle').onclick = () => {
    Audio.click();
    resolveOverflowDecision({ action: 'dismantle' });
  };
  el('btn-result-endless').onclick = () => {
    Audio.click();
    el('result-modal').classList.add('hidden');
    Engine.continueEndless();
  };
  el('btn-result-retry').onclick = startRun;
  el('btn-result-home').onclick = returnHome;
  el('btn-endless-settle').onclick = () => {
    Audio.click();
    const ok = Engine.settleEndless ? Engine.settleEndless() : false;
    if (!ok) {
      showToast('当前不在无尽模式，无法结算无尽行动', '#f87171');
      return;
    }
    isPaused = false;
    el('pause-modal').classList.add('hidden');
  };

  showPrepStep('title');
})();
