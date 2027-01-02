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
      // ——— 常备物资（N）专属像素图：一件一形 ———
      case 'field_bandage': // rolled bandage with green stripe & cross
        px(ctx, 6, 12, 20, 11, '#e2e8f0');
        px(ctx, 7, 13, 18, 9, '#f8fafc');
        px(ctx, 11, 9, 10, 6, '#e2e8f0');
        px(ctx, 14, 10, 4, 4, '#cbd5e1');
        px(ctx, 6, 17, 20, 2, col);
        px(ctx, 20, 12, 2, 6, col);
        px(ctx, 18, 14, 6, 2, col);
        px(ctx, 24, 20, 5, 3, '#e2e8f0');
        px(ctx, 8, 14, 3, 2, '#94a3b8');
        break;
      case 'orirock_shard': // jagged originium shards cluster
        px(ctx, 6, 18, 9, 8, '#475569');
        px(ctx, 13, 10, 9, 16, '#64748b');
        px(ctx, 16, 6, 5, 10, '#94a3b8');
        px(ctx, 19, 14, 8, 11, '#334155');
        px(ctx, 15, 12, 3, 8, '#cbd5e1');
        px(ctx, 21, 17, 3, 6, '#94a3b8');
        px(ctx, 9, 21, 3, 3, '#22d3ee');
        px(ctx, 22, 21, 2, 2, '#22d3ee');
        px(ctx, 17, 8, 2, 4, '#e2e8f0');
        break;
      case 'lmd_purse': // Lungmen Dollar drawstring sack
        px(ctx, 14, 3, 4, 3, '#f59e0b');
        px(ctx, 11, 6, 10, 3, '#92400e');
        px(ctx, 6, 10, 20, 15, '#f59e0b');
        px(ctx, 8, 11, 16, 13, '#fbbf24');
        px(ctx, 5, 22, 22, 4, '#b45309');
        px(ctx, 8, 9, 4, 3, '#f59e0b');
        px(ctx, 20, 9, 4, 3, '#f59e0b');
        px(ctx, 13, 14, 6, 8, '#facc15');
        px(ctx, 15, 15, 2, 6, '#92400e');
        px(ctx, 14, 17, 4, 2, '#92400e');
        px(ctx, 21, 23, 3, 2, '#fde047');
        break;
      case 'canteen_card': // canteen meal card with chip
        px(ctx, 4, 9, 24, 15, '#f8fafc');
        px(ctx, 4, 9, 24, 4, col);
        px(ctx, 8, 15, 16, 1, '#94a3b8');
        px(ctx, 8, 18, 10, 1, '#cbd5e1');
        px(ctx, 8, 21, 6, 1, '#cbd5e1');
        px(ctx, 7, 14, 4, 4, '#fbbf24');
        px(ctx, 21, 15, 2, 6, '#fb923c');
        px(ctx, 19, 17, 6, 2, '#fb923c');
        px(ctx, 22, 11, 2, 2, '#fde68a');
        break;
      case 'iron_ration': // compressed ration tin with pull tab
        px(ctx, 5, 10, 22, 13, '#365314');
        px(ctx, 6, 11, 20, 11, '#65a30d');
        px(ctx, 8, 12, 16, 3, '#a3e635');
        px(ctx, 5, 19, 22, 2, '#3f6212');
        px(ctx, 12, 8, 8, 3, '#d9f99d');
        px(ctx, 15, 6, 3, 3, '#94a3b8');
        px(ctx, 10, 16, 12, 1, '#eab308');
        px(ctx, 11, 17, 2, 3, '#4d7c0f');
        px(ctx, 19, 17, 2, 3, '#4d7c0f');
        break;
      case 'radar_dish': // portable radar dish with signal waves
        px(ctx, 5, 8, 14, 4, col);
        px(ctx, 4, 12, 16, 6, '#e2e8f0');
        px(ctx, 7, 18, 10, 3, '#94a3b8');
        px(ctx, 18, 15, 6, 2, '#94a3b8');
        px(ctx, 22, 11, 3, 7, '#f8fafc');
        px(ctx, 13, 21, 4, 6, '#64748b');
        px(ctx, 8, 27, 14, 2, '#475569');
        px(ctx, 25, 5, 2, 2, col);
        px(ctx, 26, 9, 2, 2, col);
        px(ctx, 22, 3, 2, 2, '#a5f3fc');
        break;
      case 'spring_boots': // spring-loaded boots
        px(ctx, 8, 5, 9, 13, '#1d4ed8');
        px(ctx, 8, 14, 18, 6, '#2563eb');
        px(ctx, 24, 15, 3, 5, col);
        px(ctx, 8, 19, 19, 2, '#0f172a');
        px(ctx, 9, 22, 8, 2, '#cbd5e1');
        px(ctx, 10, 25, 6, 2, '#cbd5e1');
        px(ctx, 11, 28, 4, 1, '#94a3b8');
        px(ctx, 12, 7, 2, 6, '#93c5fd');
        px(ctx, 9, 12, 6, 1, '#f8fafc');
        break;
      case 'oil_can': // lubricant oil can with drop
        px(ctx, 12, 7, 8, 4, '#92400e');
        px(ctx, 18, 4, 3, 5, '#92400e');
        px(ctx, 8, 11, 16, 15, '#b45309');
        px(ctx, 9, 12, 14, 13, col);
        px(ctx, 17, 14, 4, 7, '#78350f');
        px(ctx, 10, 14, 3, 6, '#fde047');
        px(ctx, 12, 21, 4, 4, '#f59e0b');
        px(ctx, 22, 7, 2, 4, '#fde047');
        px(ctx, 23, 12, 2, 2, '#fef08a');
        break;
      case 'training_dummy': // wooden training dummy with target
        px(ctx, 12, 5, 8, 8, '#e2e8f0');
        px(ctx, 8, 13, 16, 9, '#cbd5e1');
        px(ctx, 3, 14, 26, 3, '#94a3b8');
        px(ctx, 15, 22, 2, 6, '#78716c');
        px(ctx, 9, 27, 14, 2, '#57534e');
        px(ctx, 13, 16, 6, 4, '#ef4444');
        px(ctx, 15, 17, 2, 2, '#fef2f2');
        px(ctx, 14, 8, 4, 2, '#475569');
        px(ctx, 11, 18, 3, 2, '#ef4444');
        px(ctx, 18, 18, 3, 2, '#ef4444');
        break;
      case 'cooling_paste': // syringe tube of cooling paste
        px(ctx, 2, 14, 3, 4, '#64748b');
        px(ctx, 5, 12, 14, 8, '#cbd5e1');
        px(ctx, 7, 13, 5, 6, '#e0f2fe');
        px(ctx, 5, 15, 14, 2, col);
        px(ctx, 19, 14, 4, 4, '#94a3b8');
        px(ctx, 23, 13, 5, 6, col);
        px(ctx, 25, 11, 3, 2, '#bae6fd');
        px(ctx, 13, 21, 8, 1, '#7dd3fc');
        px(ctx, 15, 24, 2, 2, '#7dd3fc');
        break;
      case 'lucky_coin': // lucky spent brass shell casing
        px(ctx, 13, 6, 6, 16, '#d97706');
        px(ctx, 14, 7, 2, 13, col);
        px(ctx, 13, 4, 6, 3, '#f59e0b');
        px(ctx, 14, 3, 4, 2, '#fef08a');
        px(ctx, 12, 22, 8, 3, '#b45309');
        px(ctx, 15, 23, 2, 1, '#fde047');
        px(ctx, 22, 8, 2, 2, '#ffffff');
        px(ctx, 20, 11, 2, 2, '#fff');
        px(ctx, 24, 12, 2, 2, '#fef08a');
        break;
      case 'scope_lens': // blue scope lens with reticle
        px(ctx, 7, 7, 18, 18, '#1e3a8a');
        px(ctx, 5, 11, 22, 10, '#1e3a8a');
        px(ctx, 8, 8, 16, 16, col);
        px(ctx, 9, 9, 14, 14, '#1e40af');
        px(ctx, 10, 10, 12, 12, '#0f172a');
        px(ctx, 15, 10, 2, 12, col);
        px(ctx, 10, 15, 12, 2, col);
        px(ctx, 12, 12, 4, 3, '#e0f2fe');
        px(ctx, 15, 15, 2, 2, '#f87171');
        break;
      case 'sp_battery': // miniature SP battery with bolt
        px(ctx, 13, 3, 6, 3, '#cbd5e1');
        px(ctx, 11, 6, 10, 21, '#4c1d95');
        px(ctx, 12, 7, 8, 19, col);
        px(ctx, 13, 8, 2, 16, '#ddd6fe');
        px(ctx, 11, 20, 10, 7, '#2e1065');
        px(ctx, 11, 10, 10, 2, '#ede9fe');
        px(ctx, 16, 13, 3, 2, '#f8fafc');
        px(ctx, 15, 15, 3, 2, '#fff');
        px(ctx, 14, 17, 3, 2, '#f8fafc');
        break;
      case 'kevlar_patch': // woven kevlar patch with yellow stitches
        px(ctx, 5, 7, 22, 18, '#292524');
        px(ctx, 6, 8, 20, 16, col);
        px(ctx, 6, 12, 20, 1, '#475569');
        px(ctx, 6, 16, 20, 1, '#475569');
        px(ctx, 6, 20, 20, 1, '#475569');
        px(ctx, 11, 8, 1, 16, '#475569');
        px(ctx, 16, 8, 1, 16, '#475569');
        px(ctx, 21, 8, 1, 16, '#475569');
        px(ctx, 7, 9, 3, 1, '#facc15');
        px(ctx, 7, 9, 1, 3, '#facc15');
        px(ctx, 22, 22, 3, 1, '#facc15');
        px(ctx, 24, 20, 1, 3, '#facc15');
        break;
      case 'medic_gloves': // green nitrile medical glove
        px(ctx, 9, 14, 14, 10, col);
        px(ctx, 9, 6, 3, 9, col);
        px(ctx, 13, 4, 3, 11, col);
        px(ctx, 17, 5, 3, 10, col);
        px(ctx, 21, 8, 3, 7, col);
        px(ctx, 5, 15, 5, 4, col);
        px(ctx, 5, 18, 3, 4, '#10b981');
        px(ctx, 9, 22, 14, 3, '#059669');
        px(ctx, 10, 24, 12, 2, '#d1fae5');
        px(ctx, 11, 15, 3, 5, '#6ee7b7');
        break;
      case 'nomad_map': // folded nomad map with route and red X
        px(ctx, 4, 8, 8, 16, '#e7d3a1');
        px(ctx, 12, 6, 8, 16, '#d6b370');
        px(ctx, 20, 8, 8, 16, '#e7d3a1');
        px(ctx, 12, 6, 1, 16, '#a8905a');
        px(ctx, 20, 8, 1, 16, '#a8905a');
        px(ctx, 7, 20, 3, 1, '#b45309');
        px(ctx, 11, 17, 3, 1, '#b45309');
        px(ctx, 15, 14, 3, 1, '#b45309');
        px(ctx, 21, 12, 3, 1, '#b45309');
        px(ctx, 21, 8, 2, 2, '#dc2626');
        px(ctx, 23, 10, 2, 2, '#dc2626');
        px(ctx, 23, 8, 2, 2, '#dc2626');
        px(ctx, 21, 10, 2, 2, '#dc2626');
        px(ctx, 5, 11, 2, 2, '#1d4ed8');
        break;
      case 'stone_totem': // weathered wind-carved stone totem
        px(ctx, 10, 4, 12, 7, '#a8a29e');
        px(ctx, 8, 11, 16, 9, '#78716c');
        px(ctx, 11, 20, 10, 7, '#57534e');
        px(ctx, 12, 6, 2, 2, '#1c1917');
        px(ctx, 18, 6, 2, 2, '#1c1917');
        px(ctx, 14, 8, 4, 2, '#44403c');
        px(ctx, 13, 14, 6, 3, '#a8a29e');
        px(ctx, 7, 9, 4, 2, '#4d7c0f');
        px(ctx, 18, 12, 4, 2, '#4d7c0f');
        px(ctx, 10, 23, 2, 2, '#a8a29e');
        break;
      case 'signal_flare': // burning red signal flare with sparks
        px(ctx, 8, 20, 5, 8, '#b91c1c');
        px(ctx, 11, 12, 5, 10, '#dc2626');
        px(ctx, 12, 8, 3, 5, '#fed7aa');
        px(ctx, 13, 4, 2, 4, '#ffffff');
        px(ctx, 8, 5, 2, 2, '#fde047');
        px(ctx, 19, 6, 2, 2, '#fde047');
        px(ctx, 22, 11, 2, 2, '#fca5a5');
        px(ctx, 16, 10, 2, 2, '#fef08a');
        px(ctx, 21, 16, 2, 2, '#fca5a5');
        px(ctx, 6, 12, 2, 2, '#fca5a5');
        px(ctx, 13, 17, 2, 3, '#fca5a5');
        break;
      case 'brass_knuckle': // brass knuckle duster
        px(ctx, 4, 12, 24, 6, '#a16207');
        px(ctx, 5, 13, 22, 4, col);
        px(ctx, 6, 18, 6, 7, '#a16207');
        px(ctx, 12, 18, 6, 7, '#a16207');
        px(ctx, 18, 18, 6, 7, '#a16207');
        px(ctx, 7, 11, 4, 2, '#fde047');
        px(ctx, 13, 11, 4, 2, '#fde047');
        px(ctx, 19, 11, 4, 2, '#fde047');
        px(ctx, 8, 20, 2, 3, '#1c1917');
        px(ctx, 14, 20, 2, 3, '#1c1917');
        px(ctx, 20, 20, 2, 3, '#1c1917');
        px(ctx, 25, 15, 3, 6, '#ca8a04');
        break;
      case 'tin_whistle': // tin referee pea whistle
        px(ctx, 3, 15, 4, 4, '#94a3b8');
        px(ctx, 5, 13, 16, 8, '#64748b');
        px(ctx, 18, 15, 8, 4, '#cbd5e1');
        px(ctx, 20, 10, 4, 5, '#94a3b8');
        px(ctx, 21, 8, 2, 3, '#cbd5e1');
        px(ctx, 8, 14, 10, 2, '#e2e8f0');
        px(ctx, 9, 17, 3, 2, '#1e293b');
        px(ctx, 13, 17, 3, 2, '#1e293b');
        px(ctx, 25, 21, 4, 4, '#cbd5e1');
        px(ctx, 27, 23, 2, 2, '#17191c');
        break;
      case 'steel_sole': // steel insole plate with rivets
        px(ctx, 9, 4, 11, 12, '#9ca3af');
        px(ctx, 8, 14, 14, 8, '#cbd5e1');
        px(ctx, 10, 22, 15, 6, '#94a3b8');
        px(ctx, 12, 5, 4, 8, '#e2e8f0');
        px(ctx, 11, 16, 5, 4, '#64748b');
        px(ctx, 14, 24, 8, 2, '#e2e8f0');
        px(ctx, 8, 10, 2, 2, '#eab308');
        px(ctx, 17, 16, 2, 2, '#eab308');
        px(ctx, 11, 25, 2, 2, '#eab308');
        break;
      case 'fibre_vest': // woven fibre vest
        px(ctx, 8, 5, 5, 4, '#57534e');
        px(ctx, 19, 5, 5, 4, '#57534e');
        px(ctx, 8, 8, 16, 17, col);
        px(ctx, 12, 8, 8, 4, '#44403c');
        px(ctx, 14, 11, 4, 13, '#a8a29e');
        px(ctx, 9, 13, 4, 8, '#a8a29e');
        px(ctx, 19, 13, 4, 8, '#a8a29e');
        px(ctx, 8, 24, 16, 2, '#57534e');
        px(ctx, 10, 15, 1, 5, '#57534e');
        px(ctx, 22, 15, 1, 5, '#57534e');
        break;
      // ——— 精英物资（R）专属像素图 ———
      case 'black_market_badge': // black market shield badge with glowing eyes
        px(ctx, 9, 4, 14, 4, '#78350f');
        px(ctx, 6, 7, 20, 12, col);
        px(ctx, 8, 18, 16, 5, '#b45309');
        px(ctx, 12, 23, 8, 4, '#92400e');
        px(ctx, 11, 10, 10, 6, '#1c1917');
        px(ctx, 12, 12, 3, 2, '#fde047');
        px(ctx, 17, 12, 3, 2, '#fde047');
        px(ctx, 13, 16, 6, 2, '#1c1917');
        px(ctx, 8, 8, 16, 1, '#fde047');
        break;
      case 'veteran_manual': // veteran's field manual with gold chevrons
        px(ctx, 6, 5, 20, 22, '#334155');
        px(ctx, 8, 6, 16, 20, '#475569');
        px(ctx, 6, 5, 4, 22, '#1e293b');
        px(ctx, 10, 9, 12, 2, '#cbd5e1');
        px(ctx, 10, 13, 8, 1, '#94a3b8');
        px(ctx, 13, 17, 3, 2, '#facc15');
        px(ctx, 11, 19, 3, 2, '#facc15');
        px(ctx, 9, 21, 3, 2, '#facc15');
        px(ctx, 16, 19, 3, 2, '#facc15');
        px(ctx, 18, 21, 3, 2, '#facc15');
        px(ctx, 22, 23, 4, 3, '#dc2626');
        break;
      case 'sniper_scope': // long high-magnification rifle scope
        px(ctx, 3, 12, 3, 10, '#475569');
        px(ctx, 5, 13, 20, 8, '#1e293b');
        px(ctx, 6, 14, 18, 6, '#334155');
        px(ctx, 6, 14, 18, 2, '#64748b');
        px(ctx, 24, 11, 5, 12, '#0f172a');
        px(ctx, 25, 12, 3, 10, col);
        px(ctx, 26, 14, 1, 3, '#e0f2fe');
        px(ctx, 9, 10, 3, 3, '#475569');
        px(ctx, 16, 21, 5, 3, '#475569');
        px(ctx, 12, 16, 2, 2, '#f87171');
        break;
      case 'riot_shield': // tall riot ballistic shield
        px(ctx, 9, 3, 14, 4, '#64748b');
        px(ctx, 7, 6, 18, 18, col);
        px(ctx, 9, 24, 14, 4, '#64748b');
        px(ctx, 10, 27, 12, 2, '#475569');
        px(ctx, 9, 8, 14, 4, '#1e293b');
        px(ctx, 10, 9, 5, 2, '#93c5fd');
        px(ctx, 14, 15, 4, 8, '#f8fafc');
        px(ctx, 11, 17, 10, 3, '#f8fafc');
        px(ctx, 7, 8, 2, 14, '#cbd5e1');
        break;
      case 'bio_reactor': // glowing green bio reactor tank
        px(ctx, 11, 4, 10, 4, '#94a3b8');
        px(ctx, 8, 8, 16, 18, '#166534');
        px(ctx, 9, 9, 14, 16, '#22c55e');
        px(ctx, 10, 10, 12, 12, '#4ade80');
        px(ctx, 13, 12, 6, 8, '#dcfce7');
        px(ctx, 13, 15, 6, 2, '#15803d');
        px(ctx, 8, 26, 16, 3, '#134e4a');
        px(ctx, 6, 14, 2, 6, '#64748b');
        px(ctx, 24, 14, 2, 6, '#64748b');
        px(ctx, 13, 6, 3, 4, '#bbf7d0');
        break;
      case 'field_hospital': // green field hospital tent with cross
        px(ctx, 16, 4, 2, 4, '#f8fafc');
        px(ctx, 6, 12, 22, 14, '#f1f5f9');
        px(ctx, 12, 6, 10, 8, '#e2e8f0');
        px(ctx, 4, 24, 24, 3, '#cbd5e1');
        px(ctx, 13, 13, 6, 3, '#16a34a');
        px(ctx, 15, 11, 2, 7, '#16a34a');
        px(ctx, 10, 19, 4, 7, '#475569');
        px(ctx, 6, 14, 2, 10, '#cbd5e1');
        px(ctx, 25, 14, 2, 10, '#cbd5e1');
        break;
      case 'magnetic_coil': // horseshoe magnet with copper windings & arcs
        px(ctx, 6, 6, 6, 16, '#dc2626');
        px(ctx, 20, 6, 6, 16, '#dc2626');
        px(ctx, 8, 20, 8, 4, '#b91c1c');
        px(ctx, 16, 20, 8, 4, '#b91c1c');
        px(ctx, 6, 22, 8, 3, '#e2e8f0');
        px(ctx, 18, 22, 8, 3, '#e2e8f0');
        px(ctx, 5, 9, 8, 2, col);
        px(ctx, 5, 13, 8, 2, col);
        px(ctx, 19, 9, 8, 2, col);
        px(ctx, 19, 13, 8, 2, col);
        px(ctx, 15, 8, 2, 2, '#f0abfc');
        px(ctx, 15, 13, 2, 2, '#e9d5ff');
        px(ctx, 15, 18, 2, 2, '#f0abfc');
        px(ctx, 13, 10, 2, 2, '#c4b5fd');
        px(ctx, 17, 15, 2, 2, '#c4b5fd');
        break;
      case 'turbo_gear': // turbine gear with tilted blades
        px(ctx, 7, 7, 18, 18, '#c2410c');
        px(ctx, 5, 11, 22, 10, '#c2410c');
        px(ctx, 11, 5, 10, 22, '#c2410c');
        px(ctx, 8, 8, 16, 16, col);
        px(ctx, 6, 12, 20, 8, col);
        px(ctx, 12, 6, 8, 20, col);
        px(ctx, 15, 2, 2, 5, col);
        px(ctx, 15, 25, 2, 5, col);
        px(ctx, 2, 15, 5, 2, col);
        px(ctx, 25, 15, 5, 2, col);
        px(ctx, 10, 11, 4, 10, '#fed7aa');
        px(ctx, 13, 13, 8, 4, '#fde68a');
        px(ctx, 15, 14, 3, 3, '#7c2d12');
        px(ctx, 18, 10, 4, 4, '#fff7ed');
        break;
      case 'gravity_boots': // anti-gravity boots with down chevrons
        px(ctx, 7, 5, 9, 12, '#0369a1');
        px(ctx, 7, 13, 17, 6, '#0ea5e9');
        px(ctx, 22, 14, 3, 5, col);
        px(ctx, 7, 18, 18, 2, '#082f49');
        px(ctx, 7, 20, 18, 2, '#7dd3fc');
        px(ctx, 10, 7, 2, 5, '#7dd3fc');
        px(ctx, 24, 6, 2, 6, '#e0f2fe');
        px(ctx, 22, 10, 6, 2, '#e0f2fe');
        px(ctx, 24, 12, 2, 2, '#bae6fd');
        px(ctx, 7, 22, 18, 1, '#38bdf8');
        break;
      case 'command_radio': // handheld command radio with antenna
        px(ctx, 19, 3, 2, 8, '#475569');
        px(ctx, 21, 3, 2, 2, '#ef4444');
        px(ctx, 8, 9, 14, 19, '#1c1917');
        px(ctx, 9, 10, 12, 17, '#292524');
        px(ctx, 10, 11, 10, 5, '#fbbf24');
        px(ctx, 11, 12, 4, 1, '#1c1917');
        px(ctx, 11, 14, 6, 1, '#1c1917');
        px(ctx, 10, 18, 10, 1, '#57534e');
        px(ctx, 10, 20, 10, 1, '#57534e');
        px(ctx, 10, 22, 10, 1, '#57534e');
        px(ctx, 10, 24, 10, 1, '#57534e');
        px(ctx, 13, 21, 4, 2, '#facc15');
        px(ctx, 20, 21, 1, 5, '#dc2626');
        break;
      case 'acid_flask': // conical flask of dripping acid
        px(ctx, 13, 4, 6, 3, '#bae6fd');
        px(ctx, 14, 7, 4, 6, '#e0f2fe');
        px(ctx, 8, 13, 16, 4, '#a5f3fc');
        px(ctx, 5, 17, 22, 11, col);
        px(ctx, 4, 22, 24, 7, '#0891b2');
        px(ctx, 8, 18, 5, 4, '#cffafe');
        px(ctx, 11, 16, 2, 2, '#ecfeff');
        px(ctx, 18, 19, 2, 2, '#ecfeff');
        px(ctx, 15, 24, 3, 3, '#67e8f9');
        px(ctx, 26, 14, 2, 3, '#22d3ee');
        px(ctx, 27, 18, 2, 2, '#22d3ee');
        px(ctx, 21, 15, 2, 2, '#a5f3fc');
        break;
      case 'hollow_point': // hollow-point bullet cross section
        px(ctx, 14, 5, 4, 3, '#475569');
        px(ctx, 12, 4, 8, 5, '#e2e8f0');
        px(ctx, 11, 9, 10, 12, col);
        px(ctx, 12, 10, 3, 8, '#fecdd3');
        px(ctx, 11, 15, 10, 1, '#be123c');
        px(ctx, 10, 21, 12, 3, '#fbbf24');
        px(ctx, 12, 24, 8, 4, '#a16207');
        px(ctx, 15, 5, 2, 3, '#1c1917');
        px(ctx, 23, 9, 2, 2, '#fecdd3');
        px(ctx, 24, 13, 2, 2, '#fda4af');
        break;
      // ——— 稀有物资（SR）专属像素图 ———
      case 'orundum_heart': // crimson originium crystal heart
        px(ctx, 7, 8, 8, 8, col);
        px(ctx, 17, 8, 8, 8, col);
        px(ctx, 8, 14, 16, 7, '#e11d48');
        px(ctx, 10, 20, 12, 4, '#be123c');
        px(ctx, 13, 24, 6, 4, '#9f1239');
        px(ctx, 9, 9, 4, 4, '#fda4af');
        px(ctx, 14, 12, 4, 10, '#fecdd3');
        px(ctx, 12, 15, 8, 2, '#fecdd3');
        px(ctx, 15, 6, 2, 3, '#ffe4e6');
        px(ctx, 22, 5, 2, 2, '#fda4af');
        px(ctx, 5, 18, 2, 2, '#fda4af');
        break;
      case 'prts_core': // PRTS tactical core cube
        px(ctx, 10, 4, 12, 4, '#0c4a6e');
        px(ctx, 7, 8, 18, 16, '#075985');
        px(ctx, 10, 24, 12, 3, '#0c4a6e');
        px(ctx, 9, 9, 14, 14, '#0ea5e9');
        px(ctx, 11, 11, 10, 10, col);
        px(ctx, 14, 13, 4, 6, '#e0f2fe');
        px(ctx, 15, 14, 2, 4, '#ffffff');
        px(ctx, 5, 12, 4, 2, '#7dd3fc');
        px(ctx, 5, 18, 4, 2, '#7dd3fc');
        px(ctx, 23, 12, 4, 2, '#7dd3fc');
        px(ctx, 23, 18, 4, 2, '#7dd3fc');
        px(ctx, 13, 2, 6, 2, '#7dd3fc');
        px(ctx, 8, 26, 16, 2, '#0284c7');
        break;
      case 'immortal_shell': // violet armored immortal shell
        px(ctx, 12, 3, 8, 4, '#ddd6fe');
        px(ctx, 8, 7, 16, 6, col);
        px(ctx, 6, 12, 20, 10, '#8b5cf6');
        px(ctx, 9, 22, 14, 4, '#6d28d9');
        px(ctx, 13, 26, 6, 2, '#4c1d95');
        px(ctx, 9, 8, 3, 6, '#ede9fe');
        px(ctx, 14, 8, 2, 18, '#c4b5fd');
        px(ctx, 20, 13, 3, 5, '#ddd6fe');
        px(ctx, 15, 16, 2, 3, '#fef08a');
        px(ctx, 7, 14, 2, 2, '#c4b5fd');
        break;
      case 'seraph_wing': // golden seraph wings with halo
        px(ctx, 10, 12, 4, 10, '#fef3c7');
        px(ctx, 7, 8, 4, 9, '#fde68a');
        px(ctx, 4, 5, 4, 7, '#fde68a');
        px(ctx, 8, 15, 3, 6, '#fef9c3');
        px(ctx, 11, 6, 3, 8, '#fef9c3');
        px(ctx, 15, 3, 3, 7, '#fef9c3');
        px(ctx, 18, 12, 4, 10, '#fef3c7');
        px(ctx, 21, 8, 4, 9, '#fde68a');
        px(ctx, 24, 5, 4, 7, '#fde68a');
        px(ctx, 22, 15, 3, 6, '#fef9c3');
        px(ctx, 19, 6, 3, 8, '#fef9c3');
        px(ctx, 14, 6, 4, 7, '#fbbf24');
        px(ctx, 15, 22, 2, 4, '#f59e0b');
        px(ctx, 12, 24, 8, 2, '#fbbf24');
        px(ctx, 10, 26, 12, 2, '#fde68a');
        break;
      case 'suppressor': // collar suppressor device cancelling waves
        px(ctx, 8, 12, 16, 10, '#334155');
        px(ctx, 8, 14, 16, 3, col);
        px(ctx, 10, 20, 12, 4, '#1e293b');
        px(ctx, 13, 9, 6, 5, '#7dd3fc');
        px(ctx, 15, 10, 2, 3, '#e0f2fe');
        px(ctx, 4, 8, 2, 2, '#bae6fd');
        px(ctx, 6, 6, 2, 2, '#38bdf8');
        px(ctx, 24, 6, 2, 2, '#38bdf8');
        px(ctx, 26, 8, 2, 2, '#bae6fd');
        px(ctx, 11, 4, 2, 2, '#38bdf8');
        px(ctx, 19, 4, 2, 2, '#38bdf8');
        px(ctx, 6, 25, 20, 2, '#475569');
        px(ctx, 9, 13, 6, 1, '#e0f2fe');
        break;
      case 'gargoyle': // stone gargoyle statue with wings
        px(ctx, 4, 6, 6, 4, '#57534e');
        px(ctx, 2, 10, 6, 6, '#57534e');
        px(ctx, 22, 6, 6, 4, '#57534e');
        px(ctx, 24, 10, 6, 6, '#57534e');
        px(ctx, 12, 6, 8, 6, col);
        px(ctx, 11, 12, 10, 10, '#78716c');
        px(ctx, 11, 22, 4, 5, '#57534e');
        px(ctx, 17, 22, 4, 5, '#57534e');
        px(ctx, 13, 27, 6, 2, '#44403c');
        px(ctx, 11, 4, 2, 3, '#57534e');
        px(ctx, 19, 4, 2, 3, '#57534e');
        px(ctx, 13, 8, 2, 2, '#fbbf24');
        px(ctx, 17, 8, 2, 2, '#fbbf24');
        px(ctx, 14, 11, 4, 1, '#1c1917');
        px(ctx, 8, 15, 4, 2, '#57534e');
        px(ctx, 20, 15, 4, 2, '#57534e');
        break;
      case 'vampire_bed': // vampire's crimson coffin bed
        px(ctx, 8, 4, 12, 3, '#7f1d1d');
        px(ctx, 6, 7, 20, 4, '#dc2626');
        px(ctx, 7, 11, 18, 14, '#991b1b');
        px(ctx, 9, 25, 14, 3, '#7f1d1d');
        px(ctx, 10, 12, 12, 4, '#fecaca');
        px(ctx, 12, 13, 8, 1, '#f87171');
        px(ctx, 13, 10, 6, 2, '#f8fafc');
        px(ctx, 14, 10, 1, 1, '#dc2626');
        px(ctx, 17, 10, 1, 1, '#dc2626');
        px(ctx, 10, 18, 12, 1, '#7f1d1d');
        px(ctx, 10, 21, 12, 1, '#7f1d1d');
        px(ctx, 4, 6, 3, 3, '#450a0a');
        px(ctx, 25, 18, 3, 3, '#450a0a');
        break;
      case 'props_box': // pried-open props crate with loot
        px(ctx, 6, 14, 20, 12, '#92400e');
        px(ctx, 7, 15, 18, 10, '#b45309');
        px(ctx, 7, 20, 18, 1, '#78350f');
        px(ctx, 10, 15, 1, 10, '#78350f');
        px(ctx, 21, 15, 1, 10, '#78350f');
        px(ctx, 5, 6, 20, 4, '#d97706');
        px(ctx, 7, 4, 18, 3, '#fbbf24');
        px(ctx, 9, 8, 3, 3, '#a16207');
        px(ctx, 19, 8, 3, 3, '#a16207');
        px(ctx, 13, 9, 3, 6, '#facc15');
        px(ctx, 17, 10, 2, 5, '#38bdf8');
        px(ctx, 24, 25, 3, 3, '#fde047');
        px(ctx, 4, 24, 2, 2, '#fde047');
        break;
      case 'old_score': // torn old musical score fragment
        px(ctx, 6, 5, 20, 16, '#e2e8f0');
        px(ctx, 6, 21, 14, 4, '#cbd5e1');
        px(ctx, 20, 21, 3, 2, '#94a3b8');
        px(ctx, 8, 9, 16, 1, '#64748b');
        px(ctx, 8, 11, 16, 1, '#64748b');
        px(ctx, 8, 13, 16, 1, '#64748b');
        px(ctx, 8, 15, 16, 1, '#64748b');
        px(ctx, 11, 10, 3, 3, '#0f172a');
        px(ctx, 12, 8, 1, 4, '#0f172a');
        px(ctx, 18, 12, 3, 3, '#0f172a');
        px(ctx, 19, 10, 1, 4, '#0f172a');
        px(ctx, 20, 10, 2, 1, '#0f172a');
        px(ctx, 8, 18, 6, 2, '#c89b3c');
        break;
      case 'old_coin': // ancient square-holed cash coin
        px(ctx, 9, 4, 14, 3, '#b45309');
        px(ctx, 6, 7, 20, 15, '#b45309');
        px(ctx, 6, 11, 20, 10, col);
        px(ctx, 7, 8, 18, 13, col);
        px(ctx, 8, 22, 16, 5, '#b45309');
        px(ctx, 12, 12, 8, 8, '#78350f');
        px(ctx, 13, 13, 6, 6, '#121416');
        px(ctx, 10, 8, 4, 2, '#fef08a');
        px(ctx, 13, 5, 4, 2, '#fde047');
        px(ctx, 18, 22, 3, 2, '#fef08a');
        px(ctx, 22, 11, 2, 2, '#92400e');
        break;
      case 'flawless_gem': // flawless round brilliant gem
        px(ctx, 11, 5, 10, 3, '#dbeafe');
        px(ctx, 7, 8, 18, 4, '#bfdbfe');
        px(ctx, 5, 12, 22, 8, col);
        px(ctx, 7, 20, 18, 4, '#60a5fa');
        px(ctx, 11, 24, 10, 3, '#3b82f6');
        px(ctx, 9, 15, 5, 3, '#eff6ff');
        px(ctx, 17, 12, 5, 2, '#e0f2fe');
        px(ctx, 15, 17, 4, 3, '#dbeafe');
        px(ctx, 23, 6, 2, 2, '#ffffff');
        px(ctx, 5, 7, 2, 2, '#fff');
        px(ctx, 24, 22, 2, 2, '#bfdbfe');
        break;
      case 'lucky_charm': // gold lucky coin with clover emboss
        px(ctx, 8, 8, 16, 16, '#b45309');
        px(ctx, 6, 11, 20, 10, '#b45309');
        px(ctx, 8, 8, 16, 16, col);
        px(ctx, 6, 11, 20, 10, col);
        px(ctx, 9, 9, 14, 14, '#fde047');
        px(ctx, 12, 10, 4, 4, '#16a34a');
        px(ctx, 16, 10, 4, 4, '#16a34a');
        px(ctx, 12, 15, 4, 4, '#16a34a');
        px(ctx, 16, 15, 4, 4, '#16a34a');
        px(ctx, 15, 18, 2, 5, '#15803d');
        px(ctx, 15, 20, 4, 2, '#15803d');
        px(ctx, 10, 11, 2, 2, '#fef08a');
        break;
      case 'scrap_medal': // Victoria "scrap" medal with cog
        px(ctx, 11, 4, 10, 5, '#7f1d1d');
        px(ctx, 13, 4, 2, 5, '#f8fafc');
        px(ctx, 18, 4, 2, 5, '#1d4ed8');
        px(ctx, 8, 10, 16, 14, '#57534e');
        px(ctx, 6, 13, 20, 8, '#57534e');
        px(ctx, 11, 8, 10, 4, '#57534e');
        px(ctx, 11, 22, 10, 4, '#57534e');
        px(ctx, 9, 11, 14, 12, col);
        px(ctx, 7, 14, 18, 6, col);
        px(ctx, 12, 14, 8, 6, '#374151');
        px(ctx, 14, 15, 4, 4, '#d1d5db');
        px(ctx, 11, 12, 2, 2, '#e5e7eb');
        px(ctx, 20, 19, 3, 2, '#b45309');
        break;
      case 'gilded_silver': // old Gaul gilded silver coin
        px(ctx, 9, 4, 14, 3, '#94a3b8');
        px(ctx, 6, 7, 20, 15, '#94a3b8');
        px(ctx, 8, 22, 16, 5, '#64748b');
        px(ctx, 7, 8, 18, 13, col);
        px(ctx, 8, 10, 16, 9, '#e2e8f0');
        px(ctx, 13, 10, 5, 5, '#475569');
        px(ctx, 12, 14, 8, 4, '#475569');
        px(ctx, 12, 18, 8, 2, '#475569');
        px(ctx, 18, 12, 2, 2, '#475569');
        px(ctx, 7, 8, 18, 1, '#facc15');
        px(ctx, 7, 20, 18, 1, '#f59e0b');
        px(ctx, 8, 8, 1, 13, '#fde047');
        px(ctx, 23, 8, 1, 13, '#b45309');
        px(ctx, 22, 6, 2, 2, '#ffffff');
        break;
      case 'alysse_purse': // Elysee ornate drawstring purse
        px(ctx, 13, 3, 6, 3, '#facc15');
        px(ctx, 10, 6, 12, 3, '#b45309');
        px(ctx, 12, 6, 8, 2, '#fde047');
        px(ctx, 8, 9, 8, 4, '#fbbf24');
        px(ctx, 15, 9, 9, 4, '#f59e0b');
        px(ctx, 6, 13, 20, 12, '#f59e0b');
        px(ctx, 8, 14, 16, 10, '#fbbf24');
        px(ctx, 8, 25, 16, 3, '#b45309');
        px(ctx, 15, 10, 1, 18, '#fde047');
        px(ctx, 10, 15, 3, 6, '#fde68a');
        px(ctx, 7, 9, 2, 5, '#fde047');
        px(ctx, 23, 9, 2, 5, '#fde047');
        px(ctx, 13, 18, 6, 3, '#fef3c7');
        px(ctx, 15, 19, 2, 2, '#b45309');
        px(ctx, 10, 27, 3, 1, '#facc15');
        px(ctx, 19, 27, 3, 1, '#facc15');
        break;
      case 'vanilla_soda': // vanilla sarsaparilla soda can with straw
        px(ctx, 14, 3, 2, 7, '#f8fafc');
        px(ctx, 16, 4, 6, 2, '#f8fafc');
        px(ctx, 10, 7, 12, 3, '#d9f99d');
        px(ctx, 11, 8, 4, 1, '#f8fafc');
        px(ctx, 9, 8, 14, 20, '#4d7c0f');
        px(ctx, 10, 9, 12, 18, col);
        px(ctx, 10, 14, 12, 8, '#ecfccb');
        px(ctx, 12, 16, 8, 2, '#65a30d');
        px(ctx, 13, 19, 2, 2, '#65a30d');
        px(ctx, 17, 20, 2, 2, '#65a30d');
        px(ctx, 10, 26, 12, 2, '#3f6212');
        px(ctx, 21, 18, 3, 3, '#d9f99d');
        px(ctx, 24, 13, 2, 2, '#bef264');
        break;
      case 'ball_juice': // ball-ball fruit juice bottle with bubbles
        px(ctx, 13, 3, 6, 4, '#fbcfe8');
        px(ctx, 14, 7, 4, 4, '#f9a8d4');
        px(ctx, 9, 11, 14, 15, '#f472b6');
        px(ctx, 10, 12, 12, 13, '#fbcfe8');
        px(ctx, 10, 17, 12, 8, '#ec4899');
        px(ctx, 11, 18, 4, 4, '#f9a8d4');
        px(ctx, 16, 20, 4, 4, '#fce7f3');
        px(ctx, 13, 13, 3, 3, '#f472b6');
        px(ctx, 17, 13, 2, 2, '#f472b6');
        px(ctx, 9, 26, 14, 2, '#be185d');
        px(ctx, 13, 6, 2, 4, '#f9a8d4');
        break;
      case 'pate': // foie gras pate jar with feather quill
        px(ctx, 8, 8, 16, 3, '#fda4af');
        px(ctx, 10, 5, 12, 4, '#f8fafc');
        px(ctx, 13, 4, 6, 2, '#fb923c');
        px(ctx, 8, 10, 16, 15, '#7c2d12');
        px(ctx, 9, 12, 14, 12, '#fb923c');
        px(ctx, 11, 15, 5, 3, '#fed7aa');
        px(ctx, 11, 20, 10, 1, '#7c2d12');
        px(ctx, 21, 20, 3, 3, '#f1f5f9');
        px(ctx, 23, 17, 3, 4, '#e2e8f0');
        px(ctx, 24, 14, 2, 4, '#cbd5e1');
        px(ctx, 26, 10, 2, 5, '#94a3b8');
        break;
      case 'tequila': // wasteland agave tequila bottle
        px(ctx, 13, 3, 6, 4, '#c2410c');
        px(ctx, 14, 7, 4, 4, '#bef264');
        px(ctx, 9, 11, 14, 15, '#65a30d');
        px(ctx, 10, 12, 12, 13, col);
        px(ctx, 10, 18, 12, 5, '#fef9c3');
        px(ctx, 12, 19, 3, 3, '#4d7c0f');
        px(ctx, 16, 19, 4, 2, '#4d7c0f');
        px(ctx, 9, 26, 14, 2, '#3f6212');
        px(ctx, 11, 13, 2, 5, '#d9f99d');
        px(ctx, 24, 22, 4, 2, '#4d7c0f');
        px(ctx, 25, 19, 2, 4, '#65a30d');
        px(ctx, 26, 16, 2, 4, '#a3e635');
        break;
      case 'morgan_brew': // Captain Morgan's spiced rum with hat label
        px(ctx, 13, 3, 6, 3, '#1c1917');
        px(ctx, 13, 6, 6, 2, '#f59e0b');
        px(ctx, 14, 8, 4, 4, '#b45309');
        px(ctx, 9, 12, 14, 14, '#78350f');
        px(ctx, 10, 13, 12, 12, '#f59e0b');
        px(ctx, 10, 18, 12, 6, '#fef3c7');
        px(ctx, 12, 19, 8, 2, '#1c1917');
        px(ctx, 14, 20, 4, 3, '#1c1917');
        px(ctx, 13, 17, 6, 2, '#1e293b');
        px(ctx, 16, 17, 2, 5, '#1c1917');
        px(ctx, 9, 26, 14, 2, '#451a03');
        px(ctx, 11, 14, 2, 4, '#fde68a');
        break;
      case 'coin_toy': // coin-operated tin toy robot
        px(ctx, 15, 2, 2, 5, '#fde047');
        px(ctx, 12, 3, 8, 3, '#94a3b8');
        px(ctx, 10, 6, 12, 8, '#fbbf24');
        px(ctx, 12, 8, 3, 3, '#1c1917');
        px(ctx, 17, 8, 3, 3, '#1c1917');
        px(ctx, 13, 11, 6, 1, '#b45309');
        px(ctx, 8, 14, 16, 9, '#f59e0b');
        px(ctx, 11, 16, 10, 5, '#fde68a');
        px(ctx, 13, 17, 2, 3, '#ef4444');
        px(ctx, 17, 17, 2, 3, '#ef4444');
        px(ctx, 6, 15, 3, 6, '#d97706');
        px(ctx, 23, 15, 3, 6, '#d97706');
        px(ctx, 9, 23, 5, 4, '#b45309');
        px(ctx, 18, 23, 5, 4, '#b45309');
        break;
      case 'knight_code': // code of chivalry tome with helmet emblem
        px(ctx, 6, 5, 20, 22, '#713f12');
        px(ctx, 8, 6, 16, 20, '#fde047');
        px(ctx, 6, 5, 4, 22, '#a16207');
        px(ctx, 8, 6, 16, 1, '#fef9c3');
        px(ctx, 11, 10, 10, 9, '#334155');
        px(ctx, 12, 11, 8, 3, '#64748b');
        px(ctx, 12, 15, 8, 2, '#0f172a');
        px(ctx, 15, 9, 2, 12, '#fde047');
        px(ctx, 9, 21, 14, 2, '#a16207');
        px(ctx, 13, 6, 6, 2, '#facc15');
        px(ctx, 22, 24, 4, 3, '#ef4444');
        break;
      case 'skeleton_key': // master skeleton key, diagonal
        px(ctx, 5, 5, 9, 9, '#94a3b8');
        px(ctx, 7, 7, 5, 5, '#17191c');
        px(ctx, 6, 6, 2, 2, '#e2e8f0');
        px(ctx, 9, 8, 2, 2, '#cbd5e1');
        px(ctx, 10, 6, 2, 2, '#cbd5e1');
        px(ctx, 12, 11, 3, 3, col);
        px(ctx, 14, 13, 3, 3, '#e2e8f0');
        px(ctx, 16, 15, 3, 3, col);
        px(ctx, 18, 17, 3, 3, '#e2e8f0');
        px(ctx, 20, 19, 3, 3, col);
        px(ctx, 22, 21, 3, 3, '#e2e8f0');
        px(ctx, 24, 23, 3, 3, col);
        px(ctx, 21, 25, 3, 4, '#cbd5e1');
        px(ctx, 25, 21, 4, 3, '#cbd5e1');
        px(ctx, 16, 20, 2, 4, '#94a3b8');
        px(ctx, 26, 26, 2, 2, '#e2e8f0');
        break;
      case 'banshee_kiss': // banshee's kiss, violet lips with fangs & wings
        px(ctx, 4, 9, 6, 5, '#7e22ce');
        px(ctx, 22, 9, 6, 5, '#7e22ce');
        px(ctx, 3, 13, 5, 4, '#6b21a8');
        px(ctx, 24, 13, 5, 4, '#6b21a8');
        px(ctx, 10, 12, 5, 4, col);
        px(ctx, 17, 12, 5, 4, col);
        px(ctx, 12, 10, 8, 4, '#a855f7');
        px(ctx, 9, 16, 14, 5, '#d8b4fe');
        px(ctx, 11, 20, 10, 3, '#a855f7');
        px(ctx, 14, 17, 4, 2, '#faf5ff');
        px(ctx, 13, 22, 2, 4, '#e9d5ff');
        px(ctx, 18, 21, 2, 3, '#e9d5ff');
        px(ctx, 14, 5, 4, 4, '#f0abfc');
        break;
      case 'treasure_ring': // treasure ring with pink gem
        px(ctx, 9, 13, 14, 12, '#b45309');
        px(ctx, 7, 16, 18, 7, '#b45309');
        px(ctx, 10, 14, 12, 10, col);
        px(ctx, 8, 17, 16, 5, col);
        px(ctx, 12, 17, 8, 5, '#17191c');
        px(ctx, 11, 6, 10, 6, '#f472b6');
        px(ctx, 12, 5, 8, 5, '#f9a8d4');
        px(ctx, 10, 9, 12, 3, '#f472b6');
        px(ctx, 13, 7, 3, 3, '#fce7f3');
        px(ctx, 9, 8, 2, 3, col);
        px(ctx, 21, 8, 2, 3, col);
        px(ctx, 24, 5, 2, 2, '#ffffff');
        px(ctx, 6, 11, 2, 2, '#fef08a');
        px(ctx, 25, 23, 2, 2, '#fde68a');
        break;
      case 'leithanien_medal': // Leithanian medal of honor, twin towers
        px(ctx, 11, 3, 10, 6, '#6d28d9');
        px(ctx, 14, 3, 4, 6, '#f5f3ff');
        px(ctx, 9, 9, 14, 4, '#7e22ce');
        px(ctx, 7, 12, 18, 7, col);
        px(ctx, 9, 19, 14, 4, '#7e22ce');
        px(ctx, 12, 23, 8, 3, '#581c87');
        px(ctx, 11, 12, 3, 7, '#fde047');
        px(ctx, 18, 12, 3, 7, '#fde047');
        px(ctx, 10, 11, 2, 2, '#fef08a');
        px(ctx, 20, 11, 2, 2, '#fef08a');
        px(ctx, 14, 14, 4, 2, '#fde047');
        px(ctx, 15, 16, 2, 3, '#fde047');
        px(ctx, 8, 13, 16, 1, '#e9d5ff');
        break;
      case 'rusty_hammer': // rusted iron hammer, tilted, with rust patches
        px(ctx, 6, 22, 4, 4, '#78350f');
        px(ctx, 9, 19, 4, 4, '#92400e');
        px(ctx, 12, 16, 4, 4, '#78350f');
        px(ctx, 15, 13, 4, 4, '#92400e');
        px(ctx, 15, 6, 12, 9, col);
        px(ctx, 17, 5, 10, 4, '#cbd5e1');
        px(ctx, 18, 8, 5, 4, '#b45309');
        px(ctx, 24, 12, 3, 4, '#64748b');
        px(ctx, 16, 13, 3, 3, '#b45309');
        px(ctx, 25, 6, 2, 3, '#e2e8f0');
        px(ctx, 8, 26, 4, 2, '#b45309');
        break;
      case 'clover_fossil': // four-leaf clover fossil in stone slab
        px(ctx, 4, 8, 24, 18, '#78716c');
        px(ctx, 5, 9, 22, 16, '#a8a29e');
        px(ctx, 6, 7, 20, 2, '#d6d3d1');
        px(ctx, 3, 12, 2, 10, '#57534e');
        px(ctx, 12, 10, 4, 4, '#16a34a');
        px(ctx, 16, 10, 4, 4, '#22c55e');
        px(ctx, 12, 15, 4, 4, '#22c55e');
        px(ctx, 16, 15, 4, 4, '#16a34a');
        px(ctx, 15, 19, 2, 5, '#15803d');
        px(ctx, 17, 19, 5, 2, '#15803d');
        px(ctx, 13, 11, 2, 2, '#bbf7d0');
        px(ctx, 8, 22, 3, 2, '#57534e');
        px(ctx, 21, 11, 3, 2, '#57534e');
        break;
      case 'blue_scarf': // flowing blue silk scarf with fringe
        px(ctx, 6, 8, 8, 6, '#0ea5e9');
        px(ctx, 8, 10, 4, 4, '#17191c');
        px(ctx, 8, 12, 12, 5, col);
        px(ctx, 16, 14, 10, 4, '#7dd3fc');
        px(ctx, 18, 17, 8, 4, '#0ea5e9');
        px(ctx, 12, 15, 8, 4, '#7dd3fc');
        px(ctx, 20, 20, 6, 3, col);
        px(ctx, 22, 22, 2, 4, '#bae6fd');
        px(ctx, 25, 21, 2, 4, '#bae6fd');
        px(ctx, 18, 20, 2, 4, '#e0f2fe');
        px(ctx, 14, 13, 6, 1, '#bae6fd');
        break;
      case 'red_ribbon': // red bow ribbon
        px(ctx, 5, 8, 9, 6, '#dc2626');
        px(ctx, 5, 14, 9, 6, '#b91c1c');
        px(ctx, 18, 8, 9, 6, '#dc2626');
        px(ctx, 18, 14, 9, 6, '#b91c1c');
        px(ctx, 12, 11, 8, 7, col);
        px(ctx, 14, 12, 4, 3, '#fca5a5');
        px(ctx, 7, 9, 4, 2, '#f87171');
        px(ctx, 20, 9, 4, 2, '#f87171');
        px(ctx, 12, 18, 3, 8, '#dc2626');
        px(ctx, 17, 18, 3, 8, '#b91c1c');
        px(ctx, 11, 25, 4, 2, '#b91c1c');
        px(ctx, 17, 25, 4, 2, '#7f1d1d');
        break;
      case 'canned_greens': // canned leafy greens
        px(ctx, 9, 7, 14, 3, '#d9f99d');
        px(ctx, 11, 6, 4, 2, '#f8fafc');
        px(ctx, 9, 8, 14, 20, '#3f6212');
        px(ctx, 10, 9, 12, 18, '#65a30d');
        px(ctx, 10, 13, 12, 11, '#ecfccb');
        px(ctx, 13, 15, 6, 6, '#16a34a');
        px(ctx, 15, 13, 3, 4, '#22c55e');
        px(ctx, 15, 20, 2, 4, '#15803d');
        px(ctx, 12, 25, 8, 1, '#3f6212');
        px(ctx, 11, 10, 2, 4, '#bef264');
        break;
      case 'noble_rapier': // noble rapier, slim blade with swept gold guard
        px(ctx, 15, 2, 2, 18, '#f8fafc');
        px(ctx, 16, 4, 1, 12, '#cbd5e1');
        px(ctx, 15, 2, 2, 2, '#e2e8f0');
        px(ctx, 9, 17, 3, 3, '#fde047');
        px(ctx, 20, 17, 3, 3, '#fde047');
        px(ctx, 11, 19, 10, 2, '#facc15');
        px(ctx, 12, 21, 8, 2, '#eab308');
        px(ctx, 9, 19, 1, 5, '#facc15');
        px(ctx, 22, 19, 1, 5, '#facc15');
        px(ctx, 15, 22, 2, 5, '#7c2d12');
        px(ctx, 15, 24, 2, 1, '#b45309');
        px(ctx, 14, 27, 4, 3, '#facc15');
        px(ctx, 15, 28, 2, 1, '#fef08a');
        px(ctx, 20, 9, 2, 2, '#ffffff');
        break;
      case 'holy_pendant': // epiphany pendant, radiant cross medallion
        px(ctx, 13, 3, 2, 3, '#94a3b8');
        px(ctx, 17, 3, 2, 3, '#94a3b8');
        px(ctx, 10, 5, 4, 2, '#cbd5e1');
        px(ctx, 18, 5, 4, 2, '#cbd5e1');
        px(ctx, 14, 5, 4, 2, '#facc15');
        px(ctx, 10, 8, 12, 4, '#0e7490');
        px(ctx, 8, 11, 16, 10, '#0891b2');
        px(ctx, 10, 21, 12, 4, '#0e7490');
        px(ctx, 13, 25, 6, 3, '#155e75');
        px(ctx, 10, 10, 12, 10, col);
        px(ctx, 15, 9, 2, 9, '#f0fdff');
        px(ctx, 11, 13, 10, 2, '#f0fdff');
        px(ctx, 13, 12, 6, 6, '#a5f3fc');
        px(ctx, 15, 13, 2, 4, '#ffffff');
        px(ctx, 6, 9, 2, 2, '#a5f3fc');
        px(ctx, 24, 14, 2, 2, '#a5f3fc');
        break;
      case 'silver_fork': // silver table fork
        px(ctx, 10, 4, 2, 9, '#e2e8f0');
        px(ctx, 15, 4, 2, 9, '#e2e8f0');
        px(ctx, 20, 4, 2, 9, '#e2e8f0');
        px(ctx, 10, 9, 2, 4, col);
        px(ctx, 20, 9, 2, 4, col);
        px(ctx, 12, 12, 8, 4, col);
        px(ctx, 14, 16, 4, 3, '#94a3b8');
        px(ctx, 14, 19, 4, 8, '#cbd5e1');
        px(ctx, 15, 20, 2, 6, '#e2e8f0');
        px(ctx, 14, 27, 4, 2, '#94a3b8');
        px(ctx, 11, 5, 1, 5, '#ffffff');
        break;
      case 'royal_brooch': // royal gold crown brooch with jewels
        px(ctx, 8, 10, 4, 9, '#d97706');
        px(ctx, 14, 6, 4, 13, '#d97706');
        px(ctx, 20, 10, 4, 9, '#d97706');
        px(ctx, 6, 12, 4, 7, '#b45309');
        px(ctx, 22, 12, 4, 7, '#b45309');
        px(ctx, 7, 17, 18, 6, '#f59e0b');
        px(ctx, 8, 18, 16, 4, col);
        px(ctx, 6, 22, 20, 3, '#b45309');
        px(ctx, 9, 11, 2, 5, '#fde68a');
        px(ctx, 15, 7, 2, 8, '#fde68a');
        px(ctx, 21, 11, 2, 5, '#fde68a');
        px(ctx, 10, 19, 3, 3, '#ef4444');
        px(ctx, 15, 19, 3, 3, '#38bdf8');
        px(ctx, 20, 19, 3, 3, '#22c55e');
        px(ctx, 6, 12, 2, 2, '#fde047');
        px(ctx, 24, 12, 2, 2, '#fde047');
        px(ctx, 15, 3, 3, 3, '#fef08a');
        px(ctx, 25, 8, 2, 2, '#ffffff');
        break;
      case 'dream_essence': // dream perfume flacon with atomizer bulb
        px(ctx, 22, 8, 5, 5, '#c4b5fd');
        px(ctx, 24, 10, 2, 2, '#f5f3ff');
        px(ctx, 19, 11, 4, 2, '#94a3b8');
        px(ctx, 14, 8, 6, 3, '#cbd5e1');
        px(ctx, 16, 6, 3, 3, '#e2e8f0');
        px(ctx, 12, 11, 6, 4, '#ddd6fe');
        px(ctx, 8, 15, 14, 12, col);
        px(ctx, 9, 16, 12, 10, '#d8b4fe');
        px(ctx, 9, 20, 12, 6, '#a855f7');
        px(ctx, 11, 17, 3, 3, '#f5f3ff');
        px(ctx, 8, 26, 14, 2, '#6b21a8');
        px(ctx, 13, 21, 2, 2, '#e9d5ff');
        px(ctx, 17, 22, 2, 2, '#e9d5ff');
        px(ctx, 5, 10, 2, 2, '#e9d5ff');
        px(ctx, 8, 8, 2, 2, '#f0abfc');
        px(ctx, 3, 14, 2, 2, '#d8b4fe');
        px(ctx, 24, 4, 2, 2, '#f0abfc');
        break;
      case 'royal_liqueur': // royal liqueur decanter with crown stopper
        px(ctx, 11, 4, 2, 4, '#fde047');
        px(ctx, 15, 3, 2, 5, '#fde047');
        px(ctx, 19, 4, 2, 4, '#fde047');
        px(ctx, 11, 7, 10, 2, '#facc15');
        px(ctx, 14, 9, 4, 4, '#d97706');
        px(ctx, 10, 13, 12, 3, '#f59e0b');
        px(ctx, 7, 16, 18, 4, '#f59e0b');
        px(ctx, 6, 20, 20, 7, '#fbbf24');
        px(ctx, 8, 21, 16, 5, '#fde047');
        px(ctx, 9, 27, 14, 2, '#b45309');
        px(ctx, 9, 22, 4, 3, '#fef08a');
        px(ctx, 13, 20, 6, 5, '#7c2d12');
        px(ctx, 15, 21, 2, 3, '#fde047');
        px(ctx, 25, 14, 2, 2, '#ffffff');
        break;
      case 'siracusa_rage': // Siracusan rage, red wolf head with flames
        px(ctx, 9, 5, 4, 7, '#b91c1c');
        px(ctx, 19, 5, 4, 7, '#b91c1c');
        px(ctx, 10, 7, 2, 3, '#fca5a5');
        px(ctx, 20, 7, 2, 3, '#fca5a5');
        px(ctx, 8, 10, 16, 8, '#dc2626');
        px(ctx, 10, 18, 12, 6, '#ef4444');
        px(ctx, 13, 24, 6, 3, '#991b1b');
        px(ctx, 11, 12, 3, 2, '#fde047');
        px(ctx, 18, 12, 3, 2, '#fde047');
        px(ctx, 12, 13, 1, 1, '#1c1917');
        px(ctx, 19, 13, 1, 1, '#1c1917');
        px(ctx, 15, 18, 2, 2, '#1c1917');
        px(ctx, 13, 21, 2, 3, '#f8fafc');
        px(ctx, 17, 21, 2, 3, '#f8fafc');
        px(ctx, 4, 9, 3, 3, '#f97316');
        px(ctx, 25, 9, 3, 3, '#f97316');
        px(ctx, 5, 15, 2, 3, '#fbbf24');
        px(ctx, 25, 15, 2, 3, '#fbbf24');
        break;
      case 'old_guard_blade': // blade of the old guard, curved saber
        px(ctx, 17, 3, 4, 3, '#f8fafc');
        px(ctx, 19, 5, 3, 4, '#e2e8f0');
        px(ctx, 20, 8, 3, 4, col);
        px(ctx, 20, 12, 3, 4, '#cbd5e1');
        px(ctx, 19, 16, 3, 4, '#e2e8f0');
        px(ctx, 21, 4, 2, 6, '#ffffff');
        px(ctx, 13, 19, 12, 3, '#facc15');
        px(ctx, 15, 18, 2, 5, '#fde047');
        px(ctx, 22, 18, 2, 5, '#eab308');
        px(ctx, 14, 22, 4, 5, '#7c2d12');
        px(ctx, 14, 24, 4, 1, '#b45309');
        px(ctx, 13, 27, 6, 2, '#facc15');
        px(ctx, 11, 13, 2, 3, '#f8fafc');
        px(ctx, 8, 15, 2, 2, '#e2e8f0');
        break;
      case 'silent_squad': // "Silent Squad" muted speaker badge with red slash
        px(ctx, 8, 5, 16, 3, '#0c4a6e');
        px(ctx, 6, 8, 20, 14, '#0e7490');
        px(ctx, 8, 22, 16, 4, '#0c4a6e');
        px(ctx, 10, 26, 12, 2, '#075985');
        px(ctx, 8, 9, 16, 12, '#0891b2');
        px(ctx, 10, 13, 3, 4, '#e0f2fe');
        px(ctx, 13, 11, 3, 8, '#e0f2fe');
        px(ctx, 13, 10, 2, 2, '#e0f2fe');
        px(ctx, 13, 18, 2, 2, '#e0f2fe');
        px(ctx, 18, 12, 2, 2, '#bae6fd');
        px(ctx, 20, 10, 2, 3, '#bae6fd');
        px(ctx, 18, 16, 2, 2, '#bae6fd');
        px(ctx, 20, 15, 2, 3, '#bae6fd');
        px(ctx, 17, 19, 3, 3, '#ef4444');
        px(ctx, 19, 17, 3, 3, '#ef4444');
        px(ctx, 21, 15, 3, 3, '#ef4444');
        px(ctx, 23, 13, 2, 2, '#dc2626');
        px(ctx, 11, 7, 3, 2, '#7dd3fc');
        break;
      case 'iris_flower': // originium iris flower
        px(ctx, 15, 18, 2, 10, '#15803d');
        px(ctx, 11, 22, 4, 2, '#22c55e');
        px(ctx, 17, 24, 4, 2, '#22c55e');
        px(ctx, 15, 4, 2, 8, '#c4b5fd');
        px(ctx, 12, 6, 3, 8, col);
        px(ctx, 17, 6, 3, 8, col);
        px(ctx, 9, 12, 5, 5, '#8b5cf6');
        px(ctx, 18, 12, 5, 5, '#8b5cf6');
        px(ctx, 11, 16, 3, 4, '#7c3aed');
        px(ctx, 18, 16, 3, 4, '#7c3aed');
        px(ctx, 14, 10, 4, 4, '#fde68a');
        px(ctx, 13, 12, 2, 4, '#fde68a');
        px(ctx, 17, 12, 2, 4, '#fde68a');
        px(ctx, 25, 9, 2, 5, '#f0abfc');
        px(ctx, 25, 12, 2, 3, '#e879f9');
        px(ctx, 5, 8, 2, 4, '#e9d5ff');
        px(ctx, 13, 6, 2, 2, '#ede9fe');
        break;
      case 'mourner_tears': // "Mourner's Tears", dark veil with falling tears
        px(ctx, 12, 4, 8, 3, '#1e293b');
        px(ctx, 8, 7, 16, 4, '#334155');
        px(ctx, 12, 7, 8, 2, '#475569');
        px(ctx, 6, 11, 6, 10, '#1e293b');
        px(ctx, 20, 11, 6, 10, '#1e293b');
        px(ctx, 12, 11, 8, 7, '#cbd5e1');
        px(ctx, 13, 13, 2, 2, '#334155');
        px(ctx, 17, 13, 2, 2, '#334155');
        px(ctx, 15, 16, 2, 2, '#64748b');
        px(ctx, 17, 15, 2, 4, col);
        px(ctx, 18, 19, 3, 4, '#38bdf8');
        px(ctx, 19, 23, 2, 3, '#0ea5e9');
        px(ctx, 13, 16, 2, 4, '#bae6fd');
        px(ctx, 11, 20, 2, 3, '#38bdf8');
        px(ctx, 18, 26, 2, 2, '#7dd3fc');
        px(ctx, 11, 24, 2, 2, '#38bdf8');
        px(ctx, 22, 22, 4, 2, '#f8fafc');
        px(ctx, 23, 21, 2, 4, '#e2e8f0');
        px(ctx, 24, 23, 2, 2, '#fbbf24');
        break;
      // ——— SSR 虹彩棱镜：棱镜分光 + 星芒点缀（UI 侧再叠加流光 / 闪光动画） ———
      case 'rainbow_prism':
        // incoming white beam (top-left)
        px(ctx, 3, 4, 4, 2, '#ffffff');
        px(ctx, 6, 6, 3, 2, '#f0fdff');
        px(ctx, 9, 8, 3, 2, '#e0f2fe');
        // prism triangle body (glassy, pearl tinted so CSS hue-rotate can make it iridescent)
        px(ctx, 14, 6, 4, 3, '#ffffff');
        px(ctx, 13, 9, 6, 3, '#e0f2fe');
        px(ctx, 12, 12, 8, 3, '#bae6fd');
        px(ctx, 11, 15, 10, 3, '#7dd3fc');
        px(ctx, 10, 18, 12, 3, '#e0e7ff');
        px(ctx, 9, 21, 14, 3, '#f5d0fe');
        px(ctx, 14, 7, 2, 16, '#ffffff');
        px(ctx, 12, 13, 2, 8, '#f0fdff');
        px(ctx, 18, 19, 4, 2, '#ffffff');
        // refracted rainbow fan (bottom-right)
        px(ctx, 23, 21, 2, 2, '#ff4d6d');
        px(ctx, 24, 19, 2, 2, '#ff4d6d');
        px(ctx, 25, 17, 2, 2, '#ff4d6d');
        px(ctx, 24, 23, 2, 2, '#ff9f1c');
        px(ctx, 25, 21, 2, 2, '#ff9f1c');
        px(ctx, 25, 25, 2, 2, '#ffe66d');
        px(ctx, 26, 23, 2, 2, '#ffe66d');
        px(ctx, 26, 27, 2, 2, '#4ade80');
        px(ctx, 27, 25, 2, 2, '#4ade80');
        px(ctx, 27, 29, 2, 1, '#38bdf8');
        px(ctx, 28, 27, 2, 2, '#38bdf8');
        px(ctx, 28, 29, 2, 1, '#a855f7');
        // sparkles
        px(ctx, 6, 14, 2, 2, '#ffffff');
        px(ctx, 5, 13, 4, 1, '#fef9c3');
        px(ctx, 6, 12, 1, 4, '#fef9c3');
        px(ctx, 24, 5, 2, 2, '#ffffff');
        px(ctx, 23, 6, 4, 1, '#fde68a');
        px(ctx, 24, 4, 1, 4, '#fde68a');
        px(ctx, 8, 26, 2, 2, '#ffe66d');
        px(ctx, 20, 10, 1, 3, '#ffffff');
        px(ctx, 19, 11, 3, 1, '#ffffff');
        px(ctx, 5, 22, 1, 3, '#f0abfc');
        px(ctx, 4, 23, 3, 1, '#f0abfc');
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
