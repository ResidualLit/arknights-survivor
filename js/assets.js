window.ARK = window.ARK || {};

window.ARK.Assets = (function () {
  const STORAGE_PREFIX = 'ark_custom_img_v1_';
  const cache = {}; // key -> Image | null
  const customUrls = {}; // key -> dataUrl
  let preloadTotal = 0;
  let preloadDone = 0;

  function registerSlot(key, path) {
    if (customUrls[key]) return;
    if (key in cache) return;
    cache[key] = null;
    preloadTotal++;
    const img = new Image();
    img.onload = function () {
      preloadDone++;
      if (!customUrls[key]) {
        cache[key] = img;
      }
      window.dispatchEvent(new CustomEvent('ark-asset-updated', { detail: { key } }));
    };
    img.onerror = function () {
      preloadDone++;
      window.dispatchEvent(new CustomEvent('ark-asset-updated', { detail: { key } }));
    };
    img.src = path;
  }

  function init() {
    const D = window.ARK.DATA;
    // Load persisted custom images first
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX)) {
          const assetKey = k.slice(STORAGE_PREFIX.length);
          const dataUrl = localStorage.getItem(k);
          if (dataUrl) {
            customUrls[assetKey] = dataUrl;
            const img = new Image();
            img.onload = function () {
              cache[assetKey] = img;
              window.dispatchEvent(new CustomEvent('ark-asset-updated', { detail: { key: assetKey } }));
            };
            img.src = dataUrl;
          }
        }
      }
    } catch (e) {
      // localStorage may be restricted in some environments
    }

    // Preload only the 51 real PNG assets (avoid 60+ dead 404 requests that stall mobile loading!)
    // op_<id>_sprite & op_<id>_cutin automatically reuse op_<id>_avatar in getImage().
    // Relics are rendered from PixelArt.drawRelic32 (32x32 outlined pixel art).
    Object.keys(D.LEADS).forEach((id) => {
      registerSlot(`op_${id}_avatar`, `assets/operators/${id}_avatar.png`);
    });
    Object.keys(D.SUPPORTS).forEach((id) => {
      registerSlot(`op_${id}_avatar`, `assets/operators/${id}_avatar.png`);
    });
    Object.keys(D.BOSSES).forEach((id) => {
      registerSlot(`boss_${id}`, `assets/enemies/${id}.png`);
    });
    Object.keys(D.ENEMIES).forEach((id) => {
      const def = D.ENEMIES[id] || {};
      // 变体敌人（tint / flip 的同阵营兵种）直接复用底图 PNG，避免为每个配色再放一份文件
      registerSlot(`enemy_${id}`, `assets/enemies/${def.sprite || id}.png`);
    });
    registerSlot('enemy_mon3tr', 'assets/enemies/mon3tr.png');
    Object.keys(D.MAPS).forEach((id) => {
      registerSlot(`map_${id}`, `assets/maps/${id}.png`);
    });
  }

  function setCustomImage(key, dataUrl) {
    customUrls[key] = dataUrl;
    const img = new Image();
    img.onload = function () {
      cache[key] = img;
      window.dispatchEvent(new CustomEvent('ark-asset-updated', { detail: { key } }));
    };
    img.src = dataUrl;
    // Persist if small enough
    if (dataUrl && dataUrl.length < 1800000) {
      try {
        localStorage.setItem(STORAGE_PREFIX + key, dataUrl);
      } catch (e) {
        // Ignore quota errors
      }
    }
  }

  function clearCustomImage(key) {
    delete customUrls[key];
    delete cache[key];
    try {
      localStorage.removeItem(STORAGE_PREFIX + key);
    } catch (e) {}
    window.dispatchEvent(new CustomEvent('ark-asset-updated', { detail: { key } }));
  }

  function clearAllCustom() {
    Object.keys(customUrls).forEach((k) => {
      delete cache[k];
      delete customUrls[k];
    });
    try {
      const toDel = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX)) toDel.push(k);
      }
      toDel.forEach((k) => localStorage.removeItem(k));
    } catch (e) {}
    window.dispatchEvent(new CustomEvent('ark-asset-updated', { detail: { key: '*' } }));
  }

  function getImage(key) {
    let img = cache[key];
    if (img && img.complete && img.naturalWidth > 0) return img;
    // Allow op_<id>_sprite / op_<id>_cutin to reuse op_<id>_avatar automatically
    const m = /^op_([a-z0-9_]+)_(?:sprite|cutin)$/.exec(key);
    if (m) {
      img = cache[`op_${m[1]}_avatar`];
      if (img && img.complete && img.naturalWidth > 0) return img;
    }
    return null;
  }

  // 这个 key 是否"已登记 PNG、只是还在加载"。用于区分两种情况：
  //  - 真的没有资源（藏品、补给图标、地图瓦片等，靠 PixelArt 手绘）
  //  - 有 PNG 但还没 onload（一律先留空 / 画文字徽记，绝不画任何占位角色，否则会出现"先占位后换装"的闪烁）
  function isPending(key) {
    let slot = null;
    if (key in cache) slot = key;
    else {
      const m = /^op_([a-z0-9_]+)_(?:sprite|cutin)$/.exec(key);
      if (m && (`op_${m[1]}_avatar`) in cache) slot = `op_${m[1]}_avatar`;
    }
    if (!slot) return false;
    const img = cache[slot];
    return !(img && img.complete && img.naturalWidth > 0);
  }

  function getSrc(key) {
    const img = getImage(key);
    if (img) return img.src;
    if (isPending(key)) return null;
    if (window.ARK.PixelArt) {
      return window.ARK.PixelArt.getDataUrl(key);
    }
    return null;
  }

  // 阵营配色变体：把 Q 版小人底图整体染成同一阵营色，保留像素明暗层次。
  // 结果按 (图源, 颜色, 浓度) 缓存，一局里只算一次。
  const tintCache = new Map();
  function tintedSprite(img, color, amount) {
    const key = `${img.src}|${color}|${amount}`;
    const hit = tintCache.get(key);
    if (hit) return hit;
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) return img;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const cx = cv.getContext('2d');
    cx.imageSmoothingEnabled = false;
    cx.drawImage(img, 0, 0, w, h);
    cx.globalCompositeOperation = 'color';
    cx.globalAlpha = amount;
    cx.fillStyle = color;
    cx.fillRect(0, 0, w, h);
    // 混合模式会把透明区域一起填上，用原图 alpha 裁回去
    cx.globalAlpha = 1;
    cx.globalCompositeOperation = 'destination-in';
    cx.drawImage(img, 0, 0, w, h);
    tintCache.set(key, cv);
    return cv;
  }

  function drawEntitySprite(ctx, key, x, y, radius, opts) {
    const img = getImage(key);
    const pxSprite = (!img && !isPending(key) && window.ARK.PixelArt) ? window.ARK.PixelArt.getSprite(key) : null;
    const spriteToDraw = (img && (key.startsWith('op_') || key.startsWith('enemy_') || key.startsWith('boss_'))) ? img : pxSprite;
    const borderColor = (opts && opts.borderColor) || '#00d8ff';
    const fillColor = (opts && opts.fillColor) || '#1e293b';
    const iconText = (opts && opts.icon) || '?';
    const isBoss = !!(opts && opts.isBoss);
    const flash = (opts && opts.flash) || 0;
    const bob = (opts && opts.bob) || 0;
    const tintColor = (opts && opts.tint) || null;
    const tintAmount = (opts && opts.tintAmount) || 0;
    const flip = !!(opts && opts.flip);

    if (spriteToDraw) {
      ctx.save();
      ctx.translate(x, y);

      // Soft ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.beginPath();
      ctx.ellipse(0, radius * 0.78, radius * 0.78, radius * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle tactical ring under feet
      ctx.beginPath();
      ctx.ellipse(0, radius * 0.78, radius * (isBoss ? 1.0 : 0.92), radius * (isBoss ? 0.42 : 0.36), 0, 0, Math.PI * 2);
      ctx.strokeStyle = flash > 0 ? '#ffffff' : borderColor;
      ctx.lineWidth = isBoss ? 2.6 : 1.6;
      ctx.globalAlpha = isBoss ? 0.9 : 0.65;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Full-silhouette rendering for HD transparent operator PNGs & pixel art sprites
      const isHiImg = spriteToDraw === img;
      ctx.imageSmoothingEnabled = isHiImg && img.naturalWidth > 128;
      const isHiRes = isHiImg || key.startsWith('op_') || key === 'enemy_mon3tr' || isBoss;
      let drawMult;
      let yLift;
      if (isBoss) {
        drawMult = isHiImg ? 2.95 : 2.75;
        yLift = 0.36;
      } else if (key.startsWith('op_')) {
        drawMult = isHiImg ? (img.naturalWidth <= 128 ? 3.05 : 3.2) : 2.75;
        yLift = isHiImg ? 0.42 : 0.22;
      } else if (key.startsWith('enemy_')) {
        drawMult = isHiImg ? 2.75 : (isHiRes ? 2.75 : 2.25);
        yLift = isHiImg ? 0.30 : 0.22;
      } else {
        drawMult = isHiRes ? 2.75 : 2.25;
        yLift = 0.22;
      }
      const drawSize = radius * drawMult;
      const sprite = (tintColor && tintAmount > 0) ? tintedSprite(spriteToDraw, tintColor, tintAmount) : spriteToDraw;
      ctx.save();
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2 + bob - radius * yLift, drawSize, drawSize);
      ctx.restore();

      if (flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${Math.min(0.45, flash * 0.6)})`;
        ctx.beginPath();
        ctx.arc(0, bob - radius * 0.14, radius * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(x, y);

    // Outer tactical ring
    ctx.beginPath();
    ctx.arc(0, 0, radius + (isBoss ? 4 : 2), 0, Math.PI * 2);
    ctx.fillStyle = isBoss ? 'rgba(0,0,0,0.65)' : 'rgba(0,0,0,0.45)';
    ctx.fill();
    ctx.lineWidth = isBoss ? 3.5 : 2.2;
    ctx.strokeStyle = flash > 0 ? '#ffffff' : borderColor;
    ctx.stroke();

    // Inner clipped image or vector emblem
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    if (img) {
      const aspect = img.naturalWidth / img.naturalHeight;
      let dw = radius * 2;
      let dh = radius * 2;
      if (aspect > 1) dw = dh * aspect;
      else dh = dw / aspect;
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.fillStyle = fillColor;
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

      // Subtle diagonal PRTS stripe
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.moveTo(-radius, radius * 0.2);
      ctx.lineTo(radius, -radius * 0.6);
      ctx.lineTo(radius, radius);
      ctx.lineTo(-radius, radius);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = `900 ${Math.round(radius * 0.95)}px "Microsoft YaHei", "PingFang SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(iconText, 0, 1);
    }

    if (flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.75, flash)})`;
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    }

    ctx.restore();
  }

  function getPreloadProgress() {
    return {
      loaded: preloadDone,
      total: preloadTotal,
      done: preloadTotal > 0 && preloadDone >= preloadTotal
    };
  }

  return {
    init,
    setCustomImage,
    clearCustomImage,
    clearAllCustom,
    getImage,
    getSrc,
    isPending,
    getPreloadProgress,
    drawEntitySprite
  };
})();
