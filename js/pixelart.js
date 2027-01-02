window.ARK = window.ARK || {};

window.ARK.PixelArt = (function () {
  const sprites = {}; // key -> canvas
  const dataUrls = {}; // key -> dataUrl
  const mapTiles = {}; // mapId -> canvas (128x128)
  const wallTiles = {}; // mapId -> canvas (64x64)
  let initialized = false;

  function hash2(x, y, seed) {
    let h = (x * 374761393 + y * 668265263 + (seed || 0) * 1442695041) | 0;
    h = (h ^ (h >> 13)) * 1274126177;
    h = h ^ (h >> 16);
    return (h >>> 0) / 4294967296;
  }

  function mkCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w || 1), Math.floor(h || 1));
  }

  function addOutline(canvas, outlineColor) {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext('2d');
    const src = ctx.getImageData(0, 0, w, h);
    const out = mkCanvas(w, h);
    const octx = out.getContext('2d');
    octx.fillStyle = outlineColor || '#090c14';

    const alphaAt = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return 0;
      return src.data[(y * w + x) * 4 + 3];
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (alphaAt(x, y) === 0) {
          if (alphaAt(x - 1, y) > 0 || alphaAt(x + 1, y) > 0 || alphaAt(x, y - 1) > 0 || alphaAt(x, y + 1) > 0) {
            octx.fillRect(x, y, 1, 1);
          }
        }
      }
    }
    octx.drawImage(canvas, 0, 0);
    return out;
  }

  function scaleUp(src, scale) {
    const out = mkCanvas(src.width * scale, src.height * scale);
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, out.width, out.height);
    return out;
  }

  function registerSprite(key, rawCanvas, outlineColor) {
    sprites[key] = outlineColor === false ? rawCanvas : addOutline(rawCanvas, outlineColor || '#0a0e16');
  }

  // =========================================================================

  function drawPropSprite(kind) {
    if (kind === 'prop_crate' || kind === 'pickup_chest' || kind === 'poi_drop' || kind === 'poi_emblem' || kind === 'hazard_frost_crystal' || kind === 'hazard_gelato_pylon' || kind === 'hazard_nethersea_node') {
      const c = mkCanvas(28, 28);
      const ctx = c.getContext('2d');
      if (kind === 'prop_crate') {
        // Authentic Arknights Originium Supply Crate (steel ribs + yellow/black hazard band + PRTS LED)
        px(ctx, 2, 4, 24, 20, '#1e293b');
        px(ctx, 4, 6, 20, 16, '#334155');
        // Top reinforced lid bevel
        px(ctx, 2, 4, 24, 3, '#475569');
        px(ctx, 4, 4, 20, 1, '#94a3b8');
        // Yellow/black caution stripe band across center
        for (let sx = 4; sx < 24; sx += 4) {
          px(ctx, sx, 13, 2, 3, '#facc15');
          px(ctx, sx + 2, 13, 2, 3, '#0f172a');
        }
        // Steel corner brackets
        px(ctx, 2, 4, 4, 4, '#64748b');
        px(ctx, 22, 4, 4, 4, '#64748b');
        px(ctx, 2, 20, 4, 4, '#64748b');
        px(ctx, 22, 20, 4, 4, '#64748b');
        // Vertical ribs
        px(ctx, 7, 7, 2, 14, '#1e293b');
        px(ctx, 19, 7, 2, 14, '#1e293b');
        // Glowing cyan PRTS lock LED
        px(ctx, 12, 8, 4, 3, '#0f172a');
        px(ctx, 13, 9, 2, 1, '#00d8ff');
      } else if (kind === 'pickup_chest') {
        // Ornate Integrated Strategies Supply Chest
        px(ctx, 2, 6, 24, 17, '#1e293b');
        px(ctx, 3, 7, 22, 7, '#b45309');
        px(ctx, 3, 8, 22, 3, '#f59e0b');
        px(ctx, 3, 14, 22, 8, '#334155');
        // Gold frame trim
        px(ctx, 2, 6, 24, 2, '#facc15');
        px(ctx, 2, 13, 24, 2, '#fde047');
        px(ctx, 2, 21, 24, 2, '#ca8a04');
        px(ctx, 2, 6, 2, 17, '#facc15');
        px(ctx, 24, 6, 2, 17, '#facc15');
        // Glowing central crest lock
        px(ctx, 11, 11, 6, 6, '#facc15');
        px(ctx, 12, 12, 4, 4, '#0f172a');
        px(ctx, 13, 13, 2, 2, '#38bdf8');
      } else if (kind === 'poi_drop') {
        // Rhodes Island Tactical Airdrop Pod
        px(ctx, 7, 2, 14, 4, '#00d8ff');
        px(ctx, 9, 3, 10, 2, '#e0f2fe');
        px(ctx, 5, 6, 18, 14, '#e2e8f0');
        px(ctx, 6, 7, 16, 12, '#cbd5e1');
        px(ctx, 5, 11, 18, 3, '#0f172a');
        for (let sx = 6; sx < 22; sx += 4) {
          px(ctx, sx, 11, 2, 3, '#facc15');
        }
        px(ctx, 11, 15, 6, 4, '#0284c7');
        px(ctx, 12, 16, 4, 2, '#7dd3fc');
        px(ctx, 4, 20, 20, 4, '#334155');
        px(ctx, 7, 24, 4, 2, '#64748b');
        px(ctx, 17, 24, 4, 2, '#64748b');
      } else if (kind === 'poi_emblem') {
        // Broken Wendigo Patriot Shield Emblem
        px(ctx, 5, 3, 18, 14, '#334155');
        px(ctx, 7, 17, 14, 5, '#334155');
        px(ctx, 10, 22, 8, 3, '#1e293b');
        px(ctx, 7, 5, 14, 12, '#0f172a');
        // Crimson-gold Wendigo horns crest
        px(ctx, 9, 7, 3, 5, '#f59e0b');
        px(ctx, 16, 7, 3, 5, '#f59e0b');
        px(ctx, 11, 10, 6, 5, '#dc2626');
        px(ctx, 13, 11, 2, 3, '#fef08a');
        // Crack slash
        px(ctx, 18, 4, 2, 4, '#0b0f15');
        px(ctx, 16, 8, 2, 4, '#0b0f15');
      } else if (kind === 'hazard_frost_crystal') {
        // Dark Originium base rock so the ice crystal monolith pops clearly on snowfields
        px(ctx, 4, 21, 20, 5, '#0f172a');
        px(ctx, 6, 19, 16, 4, '#1e293b');
        px(ctx, 7, 20, 4, 2, '#334155');
        px(ctx, 17, 20, 4, 2, '#334155');
        // Jagged Originium Ice Crystal spire cluster
        px(ctx, 11, 2, 6, 20, '#0c4a6e');
        px(ctx, 12, 3, 4, 17, '#38bdf8');
        px(ctx, 13, 4, 2, 11, '#e0f2fe');
        px(ctx, 5, 10, 6, 12, '#075985');
        px(ctx, 7, 11, 3, 8, '#7dd3fc');
        px(ctx, 8, 12, 1, 4, '#f0f9ff');
        px(ctx, 17, 8, 6, 14, '#075985');
        px(ctx, 18, 10, 3, 9, '#bae6fd');
        px(ctx, 19, 11, 1, 4, '#f0f9ff');
        px(ctx, 12, 17, 4, 4, '#0f172a');
        px(ctx, 13, 18, 2, 2, '#38bdf8');
      } else if (kind === 'hazard_gelato_pylon') {
        // Laterano Sankta Halo Resonator pillar
        px(ctx, 6, 2, 16, 3, '#facc15');
        px(ctx, 8, 3, 12, 1, '#fef9c3');
        px(ctx, 11, 7, 6, 14, '#f5f5f4');
        px(ctx, 12, 8, 2, 12, '#ffffff');
        px(ctx, 15, 8, 2, 12, '#cbd5e1');
        px(ctx, 9, 6, 10, 2, '#f59e0b');
        px(ctx, 8, 21, 12, 4, '#78716c');
        px(ctx, 10, 12, 8, 2, '#facc15');
      } else if (kind === 'hazard_nethersea_node') {
        // Dark obsidian-purple Nethersea Brand coral cluster with teal-cyan bioluminescent pores
        px(ctx, 4, 20, 20, 5, '#120721');
        px(ctx, 6, 16, 16, 7, '#2e1065');
        px(ctx, 5, 11, 5, 10, '#1e1033');
        px(ctx, 18, 10, 5, 11, '#1e1033');
        px(ctx, 10, 5, 8, 15, '#3b0764');
        px(ctx, 11, 6, 6, 11, '#581c87');
        px(ctx, 7, 13, 3, 5, '#6b21a8');
        px(ctx, 18, 12, 3, 5, '#6b21a8');
        // Glowing teal-cyan bioluminescent core & pores
        px(ctx, 12, 8, 4, 4, '#0891b2');
        px(ctx, 13, 9, 2, 2, '#67e8f9');
        px(ctx, 7, 15, 2, 2, '#22d3ee');
        px(ctx, 19, 14, 2, 2, '#22d3ee');
        px(ctx, 10, 18, 2, 2, '#06b6d4');
        px(ctx, 16, 17, 2, 2, '#67e8f9');
      }
      return c;
    }

    const c = mkCanvas(16, 16);
    const ctx = c.getContext('2d');
    if (kind === 'pickup_xp') {
      // 地面掉落的经验：亮青柠菱形结晶 + 近黑描边，明确"落地物资"的语义。
      // 敌方弹幕是冷色自旋六角晶体，形状、色系、描边都刻意岔开，扫一眼就能分辨。
      const rows = [
        [1, 7, 2], [2, 6, 4], [3, 5, 6], [4, 4, 8], [5, 3, 10],
        [6, 2, 12], [7, 2, 12], [8, 2, 12], [9, 2, 12],
        [10, 3, 10], [11, 4, 8], [12, 5, 6], [13, 6, 4], [14, 7, 2]
      ];
      rows.forEach(([y, x, w]) => px(ctx, x, y, w, 1, '#0b1220'));
      rows.forEach(([y, x, w]) => { if (w > 2) px(ctx, x + 1, y, w - 2, 1, '#84cc16'); });
      px(ctx, 5, 6, 3, 1, '#d9f99d');
      px(ctx, 4, 7, 2, 3, '#bef264');
      px(ctx, 7, 8, 2, 3, '#65a30d');
    } else if (kind === 'pickup_ingot') {
      px(ctx, 4, 5, 8, 6, '#ca8a04');
      px(ctx, 5, 4, 6, 6, '#facc15');
      px(ctx, 6, 5, 2, 2, '#fef9c3');
    } else if (kind === 'pickup_med') {
      px(ctx, 3, 3, 10, 10, '#f8fafc');
      px(ctx, 6, 4, 4, 8, '#22c55e');
      px(ctx, 4, 6, 8, 4, '#22c55e');
    } else if (kind === 'pickup_magnet') {
      px(ctx, 3, 3, 3, 9, '#ef4444');
      px(ctx, 10, 3, 3, 9, '#38bdf8');
      px(ctx, 3, 10, 10, 3, '#94a3b8');
      px(ctx, 3, 3, 3, 2, '#fff');
      px(ctx, 10, 3, 3, 2, '#fff');
    } else if (kind === 'pickup_nuke') {
      px(ctx, 4, 5, 8, 8, '#1e293b');
      px(ctx, 5, 6, 6, 6, '#ef4444');
      px(ctx, 7, 2, 2, 3, '#facc15');
      px(ctx, 6, 1, 2, 2, '#fef08a');
    }
    return c;
  }

  function buildMapTile(mapId) {
    const c = mkCanvas(128, 128);
    const ctx = c.getContext('2d');
    const step = 8;

    if (mapId === 'chernobog') {
      px(ctx, 0, 0, 128, 128, '#1c232d');
      for (let y = 0; y < 128; y += step) {
        for (let x = 0; x < 128; x += step) {
          const r = hash2(x, y, 1);
          if (r < 0.22) px(ctx, x, y, step, step, '#252f3d');
          else if (r > 0.86) px(ctx, x, y, step, step, '#334155');
          if (r > 0.68 && r < 0.78) px(ctx, x + 1, y + 1, 6, 5, 'rgba(224,242,254,0.22)');
          if (r < 0.06) px(ctx, x, y, 4, 4, 'rgba(250,204,21,0.18)');
        }
      }
      px(ctx, 0, 62, 128, 2, 'rgba(15,23,42,0.55)');
      px(ctx, 62, 0, 2, 128, 'rgba(15,23,42,0.55)');
      for (let i = 0; i < 128; i += 32) px(ctx, i + 4, 62, 12, 2, 'rgba(250,204,21,0.24)');
    } else if (mapId === 'iberia') {
      px(ctx, 0, 0, 128, 128, '#11182c');
      for (let y = 0; y < 128; y += step) {
        for (let x = 0; x < 128; x += step) {
          const r = hash2(x, y, 2);
          if (r < 0.28) px(ctx, x, y, step, step, '#18223d');
          else if (r > 0.84) px(ctx, x, y, step, step, '#1f2d4f');
          if (r > 0.6 && r < 0.66) px(ctx, x + 2, y + 2, 5, 2, 'rgba(34,211,238,0.18)');
          if (r > 0.9) px(ctx, x, y, 6, 4, 'rgba(168,85,247,0.25)');
        }
      }
    } else if (mapId === 'laterano') {
      for (let y = 0; y < 128; y += 32) {
        for (let x = 0; x < 128; x += 32) {
          const alt = ((x / 32) + (y / 32)) % 2 === 0;
          px(ctx, x, y, 32, 32, alt ? '#36302b' : '#2b2622');
          px(ctx, x, y, 32, 1, 'rgba(245,158,11,0.2)');
          px(ctx, x, y, 1, 32, 'rgba(245,158,11,0.2)');
          if (alt) px(ctx, x + 13, y + 13, 6, 6, 'rgba(250,204,21,0.14)');
        }
      }
    } else {
      px(ctx, 0, 0, 128, 128, '#172622');
      for (let y = 0; y < 128; y += step) {
        for (let x = 0; x < 128; x += step) {
          const r = hash2(x, y, 4);
          if (r < 0.25) px(ctx, x, y, step, step, '#1e322c');
          else if (r > 0.85) px(ctx, x, y, step, step, '#233b33');
          if (r > 0.72 && r < 0.77) px(ctx, x, y + 3, 8, 2, 'rgba(52,211,153,0.16)');
        }
      }
      px(ctx, 56, 56, 12, 12, 'rgba(239,68,68,0.12)');
      px(ctx, 58, 58, 8, 8, '#172622');
      px(ctx, 60, 60, 4, 4, 'rgba(239,68,68,0.14)');
    }
    return c;
  }

  function buildWallTile(mapId) {
    const c = mkCanvas(64, 64);
    const ctx = c.getContext('2d');
    if (mapId === 'laterano') {
      // Ornate marble colonnade pillars, golden Sankta halo trim, stained-glass alcoves
      px(ctx, 0, 0, 64, 64, '#2f2924');
      px(ctx, 0, 0, 64, 6, '#f59e0b');
      px(ctx, 0, 2, 64, 2, '#fef08a');
      px(ctx, 0, 58, 64, 6, '#f59e0b');
      px(ctx, 0, 60, 64, 2, '#fef08a');
      for (let x = 0; x < 64; x += 32) {
        // Stained-glass alcove
        px(ctx, x + 2, 10, 10, 44, '#1c1917');
        px(ctx, x + 4, 14, 6, 36, '#3b2f26');
        px(ctx, x + 5, 16, 4, 12, '#d97706');
        px(ctx, x + 5, 30, 4, 16, '#0284c7');
        // Fluted marble pillar
        px(ctx, x + 14, 8, 16, 48, '#57534e');
        px(ctx, x + 16, 8, 4, 48, '#a8a29e');
        px(ctx, x + 22, 8, 3, 48, '#78716c');
        px(ctx, x + 27, 8, 2, 48, '#44403c');
        // Pillar cap & base
        px(ctx, x + 12, 8, 20, 4, '#d6d3d1');
        px(ctx, x + 12, 52, 20, 4, '#d6d3d1');
        px(ctx, x + 19, 13, 6, 2, '#facc15');
      }
    } else {
      // Jagged abyssal reef cliffs encrusted with glowing violet-cyan Nethersea crystals
      px(ctx, 0, 0, 64, 64, '#0f0c24');
      for (let y = 0; y < 64; y += 16) {
        for (let x = 0; x < 64; x += 16) {
          const r = hash2(x, y, 9);
          px(ctx, x, y, 16, 16, '#14112e');
          px(ctx, x + 1, y + 1, 14, 14, r > 0.5 ? '#26144d' : '#1b1640');
          px(ctx, x + 1, y + 1, 14, 2, r > 0.5 ? '#3b1e75' : '#28215c');
          px(ctx, x + 1, y + 13, 14, 2, '#0d0a1f');
          if (r > 0.68) {
            px(ctx, x + 4, y + 4, 6, 8, '#7e22ce');
            px(ctx, x + 5, y + 5, 3, 5, '#c084fc');
            px(ctx, x + 6, y + 6, 2, 2, '#22d3ee');
          } else if (r < 0.22) {
            px(ctx, x + 6, y + 5, 4, 5, '#0891b2');
            px(ctx, x + 7, y + 6, 2, 2, '#67e8f9');
          }
        }
      }
      // Weathered stone seawall edge line
      px(ctx, 0, 0, 4, 64, '#38bdf8');
      px(ctx, 60, 0, 4, 64, '#38bdf8');
    }
    return c;
  }

  function drawLandmark48(mapId, idx) {
    const c = mkCanvas(48, 48);
    const ctx = c.getContext('2d');
    if (mapId === 'chernobog') {
      if (idx === 0) {
        // Active Originium Crystal Cluster with snow base
        px(ctx, 10, 34, 28, 8, '#cbd5e1');
        px(ctx, 14, 32, 20, 6, '#e2e8f0');
        px(ctx, 20, 8, 8, 28, '#1e293b');
        px(ctx, 22, 10, 4, 24, '#0f172a');
        px(ctx, 22, 12, 2, 14, '#f59e0b');
        px(ctx, 23, 14, 2, 6, '#fef08a');
        px(ctx, 13, 20, 7, 16, '#1e293b');
        px(ctx, 15, 22, 3, 10, '#d97706');
        px(ctx, 28, 18, 8, 18, '#0f172a');
        px(ctx, 30, 20, 3, 12, '#f59e0b');
      } else if (idx === 1) {
        // Reunion orange-striped tactical barricade & sandbags
        px(ctx, 6, 28, 36, 12, '#57534e');
        px(ctx, 8, 30, 32, 8, '#78716c');
        px(ctx, 6, 18, 36, 11, '#334155');
        px(ctx, 10, 20, 5, 7, '#f97316');
        px(ctx, 20, 20, 5, 7, '#f97316');
        px(ctx, 30, 20, 5, 7, '#f97316');
        px(ctx, 6, 16, 36, 3, '#cbd5e1'); // snow dusting
      } else {
        // Broken snow-topped streetlamp & ruined pillar
        px(ctx, 12, 28, 12, 14, '#475569');
        px(ctx, 14, 26, 8, 4, '#e2e8f0');
        px(ctx, 28, 10, 4, 32, '#334155');
        px(ctx, 22, 8, 12, 4, '#475569');
        px(ctx, 22, 12, 5, 4, '#fde047');
        px(ctx, 22, 6, 10, 2, '#f1f5f9');
      }
    } else if (mapId === 'iberia') {
      if (idx === 0) {
        // Glowing violet-cyan Nethersea coral spire
        px(ctx, 12, 34, 24, 8, '#2e1065');
        px(ctx, 18, 10, 12, 26, '#581c87');
        px(ctx, 21, 8, 6, 26, '#7e22ce');
        px(ctx, 22, 10, 3, 18, '#c084fc');
        px(ctx, 12, 20, 7, 16, '#4c1d95');
        px(ctx, 14, 22, 3, 8, '#22d3ee');
        px(ctx, 29, 18, 7, 18, '#3b0764');
        px(ctx, 31, 20, 3, 9, '#38bdf8');
      } else if (idx === 1) {
        // Weathered Iberian stone & gold lighthouse brazier beacon
        px(ctx, 15, 22, 18, 20, '#334155');
        px(ctx, 17, 24, 14, 16, '#475569');
        px(ctx, 13, 20, 22, 4, '#b45309');
        px(ctx, 16, 12, 16, 8, '#1e293b');
        px(ctx, 19, 10, 10, 8, '#facc15');
        px(ctx, 21, 8, 6, 6, '#fef08a');
        px(ctx, 14, 38, 20, 4, '#1e293b');
      } else {
        // Sunken rusted anchor & barnacle reef rock
        px(ctx, 8, 28, 32, 14, '#1e1b4b');
        px(ctx, 12, 24, 22, 10, '#312e81');
        px(ctx, 22, 10, 4, 24, '#7c2d12');
        px(ctx, 15, 13, 18, 3, '#9a3412');
        px(ctx, 14, 27, 20, 4, '#9a3412');
        px(ctx, 12, 24, 4, 4, '#7c2d12');
        px(ctx, 32, 24, 4, 4, '#7c2d12');
        px(ctx, 20, 8, 8, 3, '#b45309');
        px(ctx, 28, 32, 4, 4, '#22d3ee');
      }
    } else if (mapId === 'laterano') {
      if (idx === 0) {
        // White-marble pedestal with floating golden Sankta halo candelabrum
        px(ctx, 14, 36, 20, 6, '#a8a29e');
        px(ctx, 17, 22, 14, 14, '#d6d3d1');
        px(ctx, 19, 24, 10, 10, '#f5f5f4');
        px(ctx, 14, 19, 20, 3, '#f59e0b');
        px(ctx, 22, 12, 4, 7, '#facc15');
        px(ctx, 18, 8, 12, 2, '#fef08a');
        px(ctx, 16, 10, 2, 2, '#facc15');
        px(ctx, 30, 10, 2, 2, '#facc15');
        px(ctx, 22, 6, 4, 2, '#fff');
      } else if (idx === 1) {
        // Pink-and-gold striped Laterano dessert cart canopy
        px(ctx, 10, 26, 28, 12, '#78350f');
        px(ctx, 12, 28, 24, 8, '#f5f5f4');
        px(ctx, 12, 37, 6, 5, '#292524');
        px(ctx, 30, 37, 6, 5, '#292524');
        px(ctx, 10, 16, 2, 12, '#facc15');
        px(ctx, 36, 16, 2, 12, '#facc15');
        // Striped canopy
        for (let sx = 6; sx < 42; sx += 6) {
          px(ctx, sx, 10, 6, 8, ((sx / 6) % 2 === 0) ? '#f472b6' : '#fef3c7');
        }
        px(ctx, 6, 18, 36, 2, '#f59e0b');
      } else {
        // Fluted marble Notarial column with golden winged crest
        px(ctx, 12, 36, 24, 6, '#78716c');
        px(ctx, 15, 12, 18, 24, '#d6d3d1');
        px(ctx, 17, 12, 4, 24, '#f5f5f4');
        px(ctx, 23, 12, 3, 24, '#a8a29e');
        px(ctx, 28, 12, 3, 24, '#78716c');
        px(ctx, 12, 9, 24, 4, '#f59e0b');
        px(ctx, 20, 18, 8, 8, '#facc15');
        px(ctx, 22, 20, 4, 4, '#fef08a');
      }
    } else {
      if (idx === 0) {
        // Layered emerald ink-bamboo grove & Taihu scholar's rock
        px(ctx, 8, 28, 20, 14, '#334155');
        px(ctx, 10, 26, 14, 12, '#475569');
        px(ctx, 14, 30, 5, 5, '#172622'); // rock perforation
        px(ctx, 26, 12, 4, 30, '#047857');
        px(ctx, 33, 8, 4, 34, '#059669');
        px(ctx, 27, 14, 2, 26, '#10b981');
        px(ctx, 34, 10, 2, 30, '#34d399');
        px(ctx, 18, 10, 10, 5, '#10b981');
        px(ctx, 28, 6, 14, 5, '#34d399');
        px(ctx, 30, 16, 12, 4, '#10b981');
      } else if (idx === 1) {
        // Carved stone pagoda lantern (石灯笼) with warm vermilion glow
        px(ctx, 15, 36, 18, 6, '#334155');
        px(ctx, 19, 26, 10, 10, '#475569');
        px(ctx, 16, 16, 16, 10, '#64748b');
        px(ctx, 19, 18, 10, 6, '#ef4444');
        px(ctx, 21, 19, 6, 4, '#fde047');
        px(ctx, 10, 12, 28, 5, '#334155');
        px(ctx, 15, 8, 18, 4, '#475569');
        px(ctx, 21, 5, 6, 4, '#94a3b8');
      } else {
        // Dark-wood table with unfolded painted scroll & jade/bronze incense burner
        px(ctx, 8, 26, 32, 8, '#451a03');
        px(ctx, 10, 34, 4, 8, '#292524');
        px(ctx, 34, 34, 4, 8, '#292524');
        px(ctx, 12, 20, 18, 8, '#fef3c7');
        px(ctx, 10, 20, 3, 8, '#78350f');
        px(ctx, 29, 20, 3, 8, '#78350f');
        px(ctx, 15, 22, 10, 3, '#10b981');
        px(ctx, 33, 21, 6, 6, '#10b981');
        px(ctx, 35, 16, 2, 4, 'rgba(226,232,240,0.75)');
      }
    }
    return c;
  }

  function isOnMacroRoad(mapId, x, y) {
    if (mapId === 'chernobog') {
      const mx = ((x % 768) + 768) % 768;
      const my = ((y % 768) + 768) % 768;
      return mx < 86 || mx > 682 || my < 86 || my > 682;
    }
    if (mapId === 'iberia') {
      return Math.abs(x) < 145 || Math.abs(x) > 455;
    }
    if (mapId === 'laterano') {
      return Math.abs(y) < 120 || Math.abs(y) > 375;
    }
    // yan
    const mx = ((x % 768) + 768) % 768;
    const my = ((y % 768) + 768) % 768;
    return mx < 82 || mx > 686 || my < 82 || my > 686;
  }

  function drawBiomeMacro(ctx, mapId, camX, camY, viewW, viewH) {
    const x0 = camX - viewW / 2 - 60;
    const x1 = camX + viewW / 2 + 60;
    const y0 = camY - viewH / 2 - 60;
    const y1 = camY + viewH / 2 + 60;

    ctx.save();
    if (mapId === 'chernobog') {
      // Crossing paved tactical avenues every 768px
      const step = 768;
      const rx0 = Math.floor(x0 / step) * step;
      const ry0 = Math.floor(y0 / step) * step;
      const rw = 96;
      const half = rw / 2;
      for (let rx = rx0; rx <= x1 + step; rx += step) {
        ctx.fillStyle = 'rgba(14, 18, 26, 0.72)';
        ctx.fillRect(rx - half, y0, rw, y1 - y0);
        ctx.fillStyle = 'rgba(100, 116, 139, 0.45)';
        ctx.fillRect(rx - half, y0, 4, y1 - y0);
        ctx.fillRect(rx + half - 4, y0, 4, y1 - y0);
        // Snow shoulders
        ctx.fillStyle = 'rgba(203, 213, 225, 0.22)';
        ctx.fillRect(rx - half - 8, y0, 8, y1 - y0);
        ctx.fillRect(rx + half, y0, 8, y1 - y0);
        // Dashed yellow road markings
        ctx.fillStyle = 'rgba(250, 204, 21, 0.42)';
        for (let dy = Math.floor(y0 / 48) * 48; dy <= y1; dy += 48) {
          ctx.fillRect(rx - 2, dy, 4, 22);
        }
      }
      for (let ry = ry0; ry <= y1 + step; ry += step) {
        ctx.fillStyle = 'rgba(14, 18, 26, 0.72)';
        ctx.fillRect(x0, ry - half, x1 - x0, rw);
        ctx.fillStyle = 'rgba(100, 116, 139, 0.45)';
        ctx.fillRect(x0, ry - half, x1 - x0, 4);
        ctx.fillRect(x0, ry + half - 4, x1 - x0, 4);
        ctx.fillStyle = 'rgba(203, 213, 225, 0.22)';
        ctx.fillRect(x0, ry - half - 8, x1 - x0, 8);
        ctx.fillRect(x0, ry + half, x1 - x0, 8);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.42)';
        for (let dx = Math.floor(x0 / 48) * 48; dx <= x1; dx += 48) {
          ctx.fillRect(dx, ry - 2, 22, 4);
        }
      }
    } else if (mapId === 'iberia') {
      // Central vertical Iberian stone causeway + cyan-violet sea-foam wall edges
      ctx.fillStyle = 'rgba(24, 30, 56, 0.76)';
      ctx.fillRect(-110, y0, 220, y1 - y0);
      ctx.fillStyle = 'rgba(180, 146, 62, 0.55)';
      ctx.fillRect(-110, y0, 5, y1 - y0);
      ctx.fillRect(105, y0, 5, y1 - y0);
      // Center seam ticks
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      for (let dy = Math.floor(y0 / 96) * 96; dy <= y1; dy += 96) {
        ctx.fillRect(-98, dy, 196, 3);
      }
      // Glowing cyan-violet pixel sea-foam edging along x=+-520
      for (let dy = Math.floor(y0 / 24) * 24; dy <= y1; dy += 24) {
        const wOff = (hash2(0, dy, 7) * 14) | 0;
        ctx.fillStyle = 'rgba(34, 211, 238, 0.32)';
        ctx.fillRect(-520, dy, 10 + wOff, 14);
        ctx.fillRect(520 - 10 - wOff, dy, 10 + wOff, 14);
        ctx.fillStyle = 'rgba(168, 85, 247, 0.25)';
        ctx.fillRect(-520 + 10 + wOff, dy + 4, 8, 10);
        ctx.fillRect(520 - 18 - wOff, dy + 4, 8, 10);
      }
    } else if (mapId === 'laterano') {
      // Central horizontal crimson-and-gold cathedral processional carpet
      ctx.fillStyle = 'rgba(127, 29, 29, 0.72)';
      ctx.fillRect(x0, -84, x1 - x0, 168);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.78)';
      ctx.fillRect(x0, -84, x1 - x0, 6);
      ctx.fillRect(x0, 78, x1 - x0, 6);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.38)';
      ctx.fillRect(x0, -72, x1 - x0, 2);
      ctx.fillRect(x0, 70, x1 - x0, 2);
      // Golden halo medallions down the carpet
      for (let dx = Math.floor(x0 / 160) * 160; dx <= x1; dx += 160) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(dx, 0, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.25)';
        ctx.beginPath();
        ctx.arc(dx, 0, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      // Gold-trimmed marble curbing along y=+-440
      ctx.fillStyle = 'rgba(214, 211, 209, 0.32)';
      ctx.fillRect(x0, -440, x1 - x0, 14);
      ctx.fillRect(x0, 426, x1 - x0, 14);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.5)';
      ctx.fillRect(x0, -426, x1 - x0, 3);
      ctx.fillRect(x0, 423, x1 - x0, 3);
    } else {
      // Yan crossing dark-timber & vermilion-bordered courtyard walkways every 768px
      const step = 768;
      const rx0 = Math.floor(x0 / step) * step;
      const ry0 = Math.floor(y0 / step) * step;
      const rw = 88;
      const half = rw / 2;
      for (let rx = rx0; rx <= x1 + step; rx += step) {
        ctx.fillStyle = 'rgba(38, 22, 18, 0.78)';
        ctx.fillRect(rx - half, y0, rw, y1 - y0);
        ctx.fillStyle = 'rgba(185, 58, 52, 0.65)';
        ctx.fillRect(rx - half, y0, 4, y1 - y0);
        ctx.fillRect(rx + half - 4, y0, 4, y1 - y0);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
        for (let dy = Math.floor(y0 / 32) * 32; dy <= y1; dy += 32) {
          ctx.fillRect(rx - half + 8, dy, rw - 16, 2);
        }
      }
      for (let ry = ry0; ry <= y1 + step; ry += step) {
        ctx.fillStyle = 'rgba(38, 22, 18, 0.78)';
        ctx.fillRect(x0, ry - half, x1 - x0, rw);
        ctx.fillStyle = 'rgba(185, 58, 52, 0.65)';
        ctx.fillRect(x0, ry - half, x1 - x0, 4);
        ctx.fillRect(x0, ry + half - 4, x1 - x0, 4);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
        for (let dx = Math.floor(x0 / 32) * 32; dx <= x1; dx += 32) {
          ctx.fillRect(dx, ry - half + 8, 2, rw - 16);
        }
      }
      // Celadon stone intersection plazas
      for (let rx = rx0; rx <= x1 + step; rx += step) {
        for (let ry = ry0; ry <= y1 + step; ry += step) {
          ctx.fillStyle = 'rgba(34, 62, 54, 0.92)';
          ctx.fillRect(rx - half, ry - half, rw, rw);
          ctx.strokeStyle = 'rgba(220, 76, 66, 0.55)';
          ctx.lineWidth = 3;
          ctx.strokeRect(rx - half + 4, ry - half + 4, rw - 8, rw - 8);
        }
      }
    }
    ctx.restore();
  }

  function drawDecorChunk(ctx, mapId, cx, cy, chunkSize) {
    const count = hash2(cx, cy, mapId.length * 17) > 0.62 ? 2 : 1;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (let k = 0; k < count; k++) {
      const r = hash2(cx * 3 + k, cy * 5 - k, mapId.length * 31);
      if (r < 0.22) continue;
      const x = cx * chunkSize + Math.floor(hash2(cx + k * 7, cy, 11) * (chunkSize - 64)) + 32;
      const y = cy * chunkSize + Math.floor(hash2(cx, cy + k * 13, 23) * (chunkSize - 64)) + 32;
      if (isOnMacroRoad(mapId, x, y)) continue;
      const idx = Math.floor(hash2(cx + k, cy - k, 41) * 3) % 3;
      const sp = sprites[`landmark_${mapId}_${idx}`];
      if (!sp) continue;
      // Soft elliptical ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.beginPath();
      ctx.ellipse(x, y + 20, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(sp, x - 30, y - 36, 60, 60);
    }
    ctx.restore();
  }

  function init() {
    if (initialized) return;
    initialized = true;

    const D = window.ARK.DATA;
    ['prop_crate', 'pickup_chest', 'pickup_xp', 'pickup_ingot', 'pickup_med', 'pickup_magnet', 'pickup_nuke', 'poi_drop', 'poi_emblem', 'hazard_frost_crystal', 'hazard_gelato_pylon', 'hazard_nethersea_node'].forEach((k) => {
      registerSprite(k, drawPropSprite(k));
    });
    Object.keys(D.MAPS).forEach((id) => {
      mapTiles[id] = buildMapTile(id);
      wallTiles[id] = buildWallTile(id);
      for (let i = 0; i < 3; i++) {
        registerSprite(`landmark_${id}_${i}`, drawLandmark48(id, i));
      }
    });
    if (D.RELICS) {
      Object.keys(D.RELICS).forEach((id) => {
        registerSprite(`relic_${id}`, drawRelic32(id, D.RELICS[id]));
      });
    }
    registerSprite('supply_medkit', drawRelic32('supply_medkit', { color: '#4ade80' }));
    registerSprite('icon_ingot', drawRelic32('icon_ingot', { color: '#facc15' }));
  }

  function addPixelOutline(src, outlineHex) {
    const w = src.width;
    const h = src.height;
    const out = mkCanvas(w, h);
    const octx = out.getContext('2d');
    const sctx = src.getContext('2d');
    const img = sctx.getImageData(0, 0, w, h).data;
    octx.fillStyle = outlineHex || '#0a0e16';
    const isSolid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && img[(y * w + x) * 4 + 3] > 24;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!isSolid(x, y) && (isSolid(x - 1, y) || isSolid(x + 1, y) || isSolid(x, y - 1) || isSolid(x, y + 1))) {
          octx.fillRect(x, y, 1, 1);
        }
      }
    }
    octx.drawImage(src, 0, 0);
    return out;
  }

  function drawRelic32(id, def) {
    const c = mkCanvas(32, 32);
    const ctx = c.getContext('2d');
    const col = (def && def.color) || '#facc15';
    switch (id) {
      case 'civilight': // Sovereign floating double-halo crown
        px(ctx, 8, 4, 16, 2, '#f8fafc');
        px(ctx, 6, 6, 3, 2, '#cbd5e1');
        px(ctx, 23, 6, 3, 2, '#cbd5e1');
        px(ctx, 10, 8, 12, 2, '#e2e8f0');
        px(ctx, 6, 13, 20, 3, '#cbd5e1');
        px(ctx, 5, 16, 22, 6, '#f8fafc');
        px(ctx, 5, 22, 22, 3, '#94a3b8');
        px(ctx, 14, 10, 4, 10, '#facc15');
        px(ctx, 15, 11, 2, 7, '#fef9c3');
        px(ctx, 7, 17, 4, 4, '#38bdf8');
        px(ctx, 21, 17, 4, 4, '#38bdf8');
        px(ctx, 9, 12, 2, 5, '#e2e8f0');
        px(ctx, 21, 12, 2, 5, '#e2e8f0');
        px(ctx, 7, 23, 18, 1, '#fef08a');
        break;
      case 'shattered_crown': // Split jagged iron crown + floating shards
        px(ctx, 4, 18, 10, 5, '#94a3b8');
        px(ctx, 4, 11, 3, 7, col);
        px(ctx, 8, 14, 4, 4, '#64748b');
        px(ctx, 11, 9, 3, 6, '#cbd5e1');
        px(ctx, 18, 17, 10, 6, '#64748b');
        px(ctx, 19, 12, 3, 5, col);
        px(ctx, 24, 10, 4, 8, col);
        px(ctx, 15, 6, 3, 3, '#f8fafc');
        px(ctx, 16, 12, 2, 2, '#fef08a');
        px(ctx, 14, 24, 2, 2, '#cbd5e1');
        px(ctx, 5, 21, 8, 1, '#fef08a');
        px(ctx, 19, 21, 8, 1, '#94a3b8');
        break;
      case 'old_fan': // Traditional Yan folding fan with silk tassel
        px(ctx, 4, 10, 24, 7, '#fed7aa');
        px(ctx, 7, 6, 18, 5, '#fdba74');
        px(ctx, 10, 4, 12, 3, col);
        px(ctx, 6, 16, 20, 4, '#ea580c');
        px(ctx, 9, 8, 14, 2, '#dc2626');
        px(ctx, 11, 11, 10, 2, '#991b1b');
        px(ctx, 7, 10, 1, 10, '#78350f');
        px(ctx, 11, 7, 1, 13, '#78350f');
        px(ctx, 15, 5, 2, 16, '#451a03');
        px(ctx, 20, 7, 1, 13, '#78350f');
        px(ctx, 24, 10, 1, 10, '#78350f');
        px(ctx, 14, 21, 4, 4, '#78350f');
        px(ctx, 15, 25, 2, 4, '#dc2626');
        px(ctx, 13, 27, 2, 2, '#facc15');
        break;
      case 'golden_chalice': // Ornate gilded chalice with glowing rim
        px(ctx, 7, 5, 18, 3, '#fef08a');
        px(ctx, 8, 8, 16, 6, col);
        px(ctx, 10, 9, 4, 4, '#fef9c3');
        px(ctx, 10, 14, 12, 3, '#ca8a04');
        px(ctx, 13, 17, 6, 2, '#a16207');
        px(ctx, 14, 19, 4, 5, '#b45309');
        px(ctx, 12, 20, 8, 2, '#fef08a');
        px(ctx, 9, 24, 14, 3, col);
        px(ctx, 7, 26, 18, 2, '#a16207');
        px(ctx, 15, 10, 2, 2, '#ef4444');
        break;
      case 'kings_spear': // Diagonal golden-crimson ceremonial lance
        px(ctx, 5, 24, 4, 3, '#78350f');
        px(ctx, 7, 22, 4, 3, '#92400e');
        px(ctx, 9, 20, 4, 3, '#78350f');
        px(ctx, 11, 18, 4, 3, '#92400e');
        px(ctx, 13, 16, 4, 3, '#78350f');
        px(ctx, 13, 12, 7, 3, '#facc15');
        px(ctx, 15, 14, 3, 6, '#dc2626');
        px(ctx, 16, 11, 5, 4, '#cbd5e1');
        px(ctx, 18, 8, 6, 5, '#f8fafc');
        px(ctx, 21, 5, 6, 5, col);
        px(ctx, 24, 3, 4, 4, '#fef08a');
        break;
      case 'kings_ring': // Sovereign signet ring with faceted cyan gem
        px(ctx, 9, 13, 14, 12, '#ca8a04');
        px(ctx, 10, 14, 12, 10, col);
        px(ctx, 12, 16, 8, 6, '#121416');
        px(ctx, 11, 13, 10, 2, '#fef08a');
        px(ctx, 11, 6, 10, 6, '#0284c7');
        px(ctx, 12, 5, 8, 6, '#38bdf8');
        px(ctx, 13, 6, 4, 3, '#e0f2fe');
        px(ctx, 9, 9, 2, 4, '#facc15');
        px(ctx, 21, 9, 2, 4, '#facc15');
        break;
      case 'kettle': // Arknights Doctor's green camping kettle
        px(ctx, 11, 4, 10, 3, '#cbd5e1');
        px(ctx, 13, 7, 6, 2, '#94a3b8');
        px(ctx, 8, 10, 16, 14, '#15803d');
        px(ctx, 9, 11, 14, 12, '#22c55e');
        px(ctx, 10, 12, 5, 9, '#4ade80');
        px(ctx, 11, 13, 2, 4, '#dcfce7');
        px(ctx, 4, 13, 4, 3, '#cbd5e1');
        px(ctx, 5, 16, 3, 3, '#94a3b8');
        px(ctx, 24, 12, 3, 9, '#166534');
        px(ctx, 22, 11, 3, 2, '#166534');
        px(ctx, 22, 20, 3, 2, '#166534');
        px(ctx, 8, 24, 16, 2, '#0f172a');
        break;
      case 'radiant_weep': // Faceted violet-crystal tear with bright gleam
        px(ctx, 15, 4, 2, 3, '#f3e8ff');
        px(ctx, 13, 7, 6, 4, '#e9d5ff');
        px(ctx, 11, 11, 10, 5, '#c084fc');
        px(ctx, 9, 16, 14, 6, col);
        px(ctx, 11, 22, 10, 4, '#7e22ce');
        px(ctx, 13, 26, 6, 2, '#581c87');
        px(ctx, 11, 13, 3, 6, '#ffffff');
        px(ctx, 18, 18, 2, 4, '#f3e8ff');
        px(ctx, 6, 12, 2, 2, '#e9d5ff');
        px(ctx, 24, 15, 2, 2, '#c084fc');
        break;
      case 'rusty_blade': // Notched weathered broadsword blade
        px(ctx, 22, 4, 5, 4, '#e2e8f0');
        px(ctx, 19, 6, 6, 5, '#cbd5e1');
        px(ctx, 16, 9, 6, 5, '#94a3b8');
        px(ctx, 13, 12, 6, 5, col);
        px(ctx, 10, 15, 6, 4, '#b45309');
        px(ctx, 17, 11, 2, 2, '#78350f');
        px(ctx, 13, 14, 2, 2, '#7c2d12');
        px(ctx, 7, 17, 9, 3, '#475569');
        px(ctx, 11, 15, 3, 9, '#475569');
        px(ctx, 5, 22, 5, 4, '#78350f');
        px(ctx, 3, 25, 3, 3, '#451a03');
        break;
      case 'therapy_tape': // Retro VHS/cassette tape with dual reels
        px(ctx, 3, 8, 26, 17, '#1e293b');
        px(ctx, 4, 9, 24, 15, '#334155');
        px(ctx, 5, 10, 22, 4, col);
        px(ctx, 7, 11, 10, 2, '#ecfeff');
        px(ctx, 6, 15, 7, 7, '#0f172a');
        px(ctx, 19, 15, 7, 7, '#0f172a');
        px(ctx, 8, 17, 3, 3, '#99f6e4');
        px(ctx, 21, 17, 3, 3, '#99f6e4');
        px(ctx, 13, 17, 6, 3, '#0f172a');
        px(ctx, 14, 18, 4, 1, '#5eead4');
        px(ctx, 7, 23, 18, 1, '#0f172a');
        break;
      case 'patriot_emblem': // Heavy Wendigo kite shield emblem
        px(ctx, 6, 4, 20, 4, '#78350f');
        px(ctx, 5, 7, 22, 11, col);
        px(ctx, 7, 18, 18, 5, '#b45309');
        px(ctx, 10, 23, 12, 3, '#92400e');
        px(ctx, 13, 26, 6, 2, '#78350f');
        px(ctx, 8, 8, 16, 11, '#1c1917');
        px(ctx, 14, 6, 4, 17, '#f59e0b');
        px(ctx, 9, 12, 14, 3, '#f59e0b');
        px(ctx, 15, 8, 2, 13, '#fef08a');
        break;
      case 'rhodes_armor': // Tactical Rhodes Island chest plate rig
        px(ctx, 7, 5, 5, 5, '#475569');
        px(ctx, 20, 5, 5, 5, '#475569');
        px(ctx, 6, 9, 20, 15, '#334155');
        px(ctx, 8, 11, 16, 11, '#1e293b');
        px(ctx, 9, 12, 6, 4, col);
        px(ctx, 17, 12, 6, 4, col);
        px(ctx, 10, 18, 12, 3, '#475569');
        px(ctx, 14, 18, 4, 3, '#00d8ff');
        px(ctx, 8, 24, 16, 3, '#0f172a');
        px(ctx, 10, 25, 3, 2, '#facc15');
        px(ctx, 19, 25, 3, 2, '#facc15');
        break;
      case 'abyssal_compass': // Deep-sea brass & teal compass
        px(ctx, 13, 3, 6, 3, '#cbd5e1');
        px(ctx, 9, 6, 14, 20, '#334155');
        px(ctx, 6, 9, 20, 14, '#334155');
        px(ctx, 8, 8, 16, 16, col);
        px(ctx, 10, 10, 12, 12, '#0f172a');
        px(ctx, 15, 9, 2, 7, '#ef4444');
        px(ctx, 15, 16, 2, 7, '#e0f2fe');
        px(ctx, 9, 15, 14, 2, '#38bdf8');
        px(ctx, 14, 14, 4, 4, '#facc15');
        px(ctx, 15, 15, 2, 2, '#fff');
        break;
      case 'rhodes_medallion': // Hanging cyan-ribbon Rhodes medallion
        px(ctx, 10, 3, 4, 7, '#0284c7');
        px(ctx, 18, 3, 4, 7, '#0284c7');
        px(ctx, 13, 5, 6, 4, '#38bdf8');
        px(ctx, 9, 10, 14, 16, col);
        px(ctx, 7, 13, 18, 10, col);
        px(ctx, 10, 12, 12, 12, '#1e293b');
        px(ctx, 15, 13, 2, 10, '#e0f2fe');
        px(ctx, 11, 17, 10, 2, '#e0f2fe');
        px(ctx, 14, 16, 4, 4, '#38bdf8');
        break;
      case 'blood_sapphire': // Claw-set crimson-blue sapphire brooch
        px(ctx, 12, 5, 8, 4, '#f8fafc');
        px(ctx, 8, 9, 16, 8, col);
        px(ctx, 10, 17, 12, 6, '#1e3a8a');
        px(ctx, 13, 23, 6, 4, '#172554');
        px(ctx, 10, 10, 4, 5, '#e0f2fe');
        px(ctx, 14, 14, 4, 4, '#ef4444');
        px(ctx, 15, 15, 2, 2, '#fca5a5');
        px(ctx, 6, 11, 2, 5, '#facc15');
        px(ctx, 24, 11, 2, 5, '#facc15');
        break;
      case 'mon3tr_crystal': // Emerald-black jagged Mon3tr spine cluster
        px(ctx, 13, 3, 6, 20, '#0f172a');
        px(ctx, 14, 4, 4, 17, '#10b981');
        px(ctx, 15, 5, 2, 11, '#a7f3d0');
        px(ctx, 6, 11, 7, 13, '#0f172a');
        px(ctx, 8, 12, 4, 10, '#059669');
        px(ctx, 9, 13, 2, 5, '#6ee7b7');
        px(ctx, 19, 9, 7, 15, '#0f172a');
        px(ctx, 20, 11, 4, 11, '#059669');
        px(ctx, 21, 12, 2, 6, '#6ee7b7');
        px(ctx, 7, 23, 18, 4, '#1e293b');
        px(ctx, 10, 24, 12, 2, '#34d399');
        break;
      case 'magma_core': // Cracked volcanic obsidian core with glowing lava seams
        px(ctx, 9, 6, 14, 20, '#1c1917');
        px(ctx, 6, 9, 20, 14, '#1c1917');
        px(ctx, 8, 8, 16, 16, '#44403c');
        px(ctx, 10, 10, 12, 12, '#292524');
        px(ctx, 11, 8, 2, 16, '#f97316');
        px(ctx, 9, 14, 14, 3, '#ef4444');
        px(ctx, 14, 10, 5, 4, '#facc15');
        px(ctx, 13, 14, 6, 4, '#fef08a');
        px(ctx, 19, 18, 3, 4, '#f97316');
        break;
      case 'white_flower': // Delicate 8-petal white fox-sanctuary blossom
        px(ctx, 13, 3, 6, 8, '#f8fafc');
        px(ctx, 13, 21, 6, 8, '#e2e8f0');
        px(ctx, 3, 13, 8, 6, '#f8fafc');
        px(ctx, 21, 13, 8, 6, '#e2e8f0');
        px(ctx, 6, 6, 6, 6, '#e2e8f0');
        px(ctx, 20, 6, 6, 6, '#f8fafc');
        px(ctx, 6, 20, 6, 6, '#cbd5e1');
        px(ctx, 20, 20, 6, 6, '#e2e8f0');
        px(ctx, 11, 11, 10, 10, '#fef08a');
        px(ctx, 13, 13, 6, 6, '#facc15');
        px(ctx, 14, 14, 2, 2, '#fff');
        break;
      case 'venom_vial': // Corked round-bottom toxic reagent flask
        px(ctx, 12, 3, 8, 4, '#92400e');
        px(ctx, 13, 4, 6, 2, '#b45309');
        px(ctx, 11, 7, 10, 2, '#e2e8f0');
        px(ctx, 13, 9, 6, 4, '#cbd5e1');
        px(ctx, 8, 13, 16, 12, '#0e7490');
        px(ctx, 6, 16, 20, 7, '#0891b2');
        px(ctx, 9, 17, 14, 6, '#22d3ee');
        px(ctx, 10, 18, 3, 4, '#cffafe');
        px(ctx, 18, 19, 2, 2, '#a5f3fc');
        px(ctx, 15, 14, 2, 2, '#ecfeff');
        break;
      case 'vampire_fang': // Crimson-tipped twin Sarkaz fangs
        px(ctx, 6, 5, 20, 5, '#e2e8f0');
        px(ctx, 7, 6, 18, 3, '#f8fafc');
        px(ctx, 7, 10, 6, 9, '#f8fafc');
        px(ctx, 8, 19, 4, 5, '#dc2626');
        px(ctx, 9, 24, 2, 3, '#991b1b');
        px(ctx, 19, 10, 6, 10, '#f8fafc');
        px(ctx, 20, 20, 4, 5, '#dc2626');
        px(ctx, 21, 25, 2, 3, '#991b1b');
        px(ctx, 13, 10, 6, 3, '#cbd5e1');
        break;
      case 'chariot_wheel': // Spoked bronze tactical chariot wheel
        px(ctx, 8, 5, 16, 22, '#b45309');
        px(ctx, 5, 8, 22, 16, '#b45309');
        px(ctx, 7, 7, 18, 18, col);
        px(ctx, 10, 10, 12, 12, '#121416');
        px(ctx, 15, 6, 2, 20, col);
        px(ctx, 6, 15, 20, 2, col);
        px(ctx, 10, 10, 3, 3, '#ca8a04');
        px(ctx, 19, 10, 3, 3, '#ca8a04');
        px(ctx, 10, 19, 3, 3, '#ca8a04');
        px(ctx, 19, 19, 3, 3, '#ca8a04');
        px(ctx, 13, 13, 6, 6, '#fef08a');
        px(ctx, 15, 15, 2, 2, '#78350f');
        break;
      case 'cursed_coin': // Ancient cracked square-hole Yan coin with violet aura
        px(ctx, 8, 6, 16, 20, '#92400e');
        px(ctx, 6, 8, 20, 16, '#92400e');
        px(ctx, 8, 8, 16, 16, col);
        px(ctx, 12, 12, 8, 8, '#121416');
        px(ctx, 10, 10, 2, 2, '#fef08a');
        px(ctx, 19, 7, 2, 6, '#a855f7');
        px(ctx, 17, 12, 2, 4, '#c084fc');
        px(ctx, 11, 20, 2, 5, '#a855f7');
        break;
      case 'icon_ingot': // Beveled gold Originium ingot bar
        px(ctx, 5, 11, 22, 12, '#b45309');
        px(ctx, 7, 9, 18, 12, col);
        px(ctx, 9, 11, 14, 5, '#fef08a');
        px(ctx, 10, 12, 6, 2, '#fff');
        px(ctx, 13, 17, 6, 2, '#d97706');
        px(ctx, 6, 22, 20, 2, '#78350f');
        break;
      case 'overclock_chip': // High-density PRTS processor chip with gold pins
        for (let p = 8; p <= 22; p += 4) {
          px(ctx, p, 3, 2, 4, '#facc15');
          px(ctx, p, 25, 2, 4, '#facc15');
          px(ctx, 3, p, 4, 2, '#facc15');
          px(ctx, 25, p, 4, 2, '#facc15');
        }
        px(ctx, 7, 7, 18, 18, '#0369a1');
        px(ctx, 9, 9, 14, 14, '#0f172a');
        px(ctx, 11, 11, 10, 10, '#0284c7');
        px(ctx, 13, 13, 6, 6, '#38bdf8');
        px(ctx, 14, 14, 3, 3, '#e0f2fe');
        break;
      case 'glass_cannon': // Slender crimson-gold oath rapier
        px(ctx, 15, 2, 2, 16, '#ffe4e6');
        px(ctx, 14, 5, 4, 13, col);
        px(ctx, 15, 5, 2, 12, '#fda4af');
        px(ctx, 7, 18, 18, 3, '#facc15');
        px(ctx, 9, 19, 14, 1, '#fef08a');
        px(ctx, 14, 21, 4, 6, '#4c0519');
        px(ctx, 13, 27, 6, 3, '#facc15');
        break;
      case 'lightning_rod': // High-voltage electric arc bolt
        px(ctx, 17, 3, 7, 4, '#fef08a');
        px(ctx, 13, 7, 9, 5, col);
        px(ctx, 8, 12, 14, 4, '#e0f2fe');
        px(ctx, 13, 16, 8, 5, col);
        px(ctx, 9, 21, 7, 4, '#fef08a');
        px(ctx, 7, 25, 5, 4, '#f59e0b');
        px(ctx, 10, 13, 8, 2, '#fff');
        break;
      case 'frost_heart': // Faceted crystalline ice heart
        px(ctx, 6, 8, 8, 8, '#38bdf8');
        px(ctx, 18, 8, 8, 8, '#38bdf8');
        px(ctx, 8, 14, 16, 6, col);
        px(ctx, 10, 20, 12, 4, '#0284c7');
        px(ctx, 13, 24, 6, 3, '#0369a1');
        px(ctx, 15, 27, 2, 2, '#0c4a6e');
        px(ctx, 8, 10, 3, 3, '#f0f9ff');
        px(ctx, 20, 10, 2, 3, '#e0f2fe');
        px(ctx, 14, 13, 4, 6, '#e0f2fe');
        break;
      case 'lucky_dice': // Beveled ivory gaming die with red/dark pips
        px(ctx, 6, 6, 20, 20, '#cbd5e1');
        px(ctx, 7, 7, 18, 18, '#f8fafc');
        px(ctx, 7, 23, 18, 2, '#94a3b8');
        px(ctx, 9, 9, 3, 3, '#dc2626');
        px(ctx, 20, 9, 3, 3, '#1e293b');
        px(ctx, 14, 14, 4, 4, '#dc2626');
        px(ctx, 9, 19, 3, 3, '#1e293b');
        px(ctx, 20, 19, 3, 3, '#1e293b');
        break;
      case 'black_tulip': // Obsidian-violet blooming tulip with thorns
        px(ctx, 15, 18, 2, 11, '#15803d');
        px(ctx, 9, 21, 6, 4, '#22c55e');
        px(ctx, 17, 20, 6, 4, '#22c55e');
        px(ctx, 9, 7, 14, 11, '#3b0764');
        px(ctx, 8, 5, 5, 11, col);
        px(ctx, 19, 5, 5, 11, col);
        px(ctx, 13, 6, 6, 11, '#7e22ce');
        px(ctx, 14, 7, 3, 6, '#d8b4fe');
        px(ctx, 10, 17, 12, 2, '#1e1033');
        break;
      case 'supply_medkit': // Rhodes Island emergency white-green medkit
      default:
        px(ctx, 11, 5, 10, 4, '#64748b');
        px(ctx, 13, 6, 6, 3, '#121416');
        px(ctx, 5, 9, 22, 17, '#e2e8f0');
        px(ctx, 6, 10, 20, 15, '#f8fafc');
        px(ctx, 6, 23, 20, 2, '#cbd5e1');
        px(ctx, 14, 12, 4, 10, '#22c55e');
        px(ctx, 11, 15, 10, 4, '#22c55e');
        px(ctx, 15, 13, 2, 2, '#86efac');
        break;
    }
    return addPixelOutline(c, '#0a0e16');
  }

  // 角色立绘一律走 assets/*.png，这里只剩地图/道具/藏品图标等手绘资源，key 直通
  function resolveKey(key) {
    return key;
  }

  function getSprite(key) {
    if (!initialized) init();
    return sprites[resolveKey(key)] || null;
  }

  function getDataUrl(key) {
    if (!initialized) init();
    const rk = resolveKey(key);
    if (!sprites[rk]) return null;
    if (!dataUrls[rk]) {
      const scaled = scaleUp(sprites[rk], 4);
      dataUrls[rk] = scaled.toDataURL('image/png');
    }
    return dataUrls[rk];
  }

  function getMapTile(mapId) {
    if (!initialized) init();
    return mapTiles[mapId] || null;
  }

  function getWallTile(mapId) {
    if (!initialized) init();
    return wallTiles[mapId] || null;
  }

  return {
    init,
    getSprite,
    getDataUrl,
    getMapTile,
    getWallTile,
    drawDecorChunk,
    drawBiomeMacro
  };
})();
