window.ARK = window.ARK || {};

window.ARK.PixelArt = (function () {
  const sprites = {}; // key -> canvas
  const dataUrls = {}; // key -> dataUrl
  const mapTiles = {}; // mapId -> canvas (128x128)
  const wallTiles = {}; // mapId -> canvas (64x64)
  let initialized = false;

  // Deterministic pseudo-random for chunk decorations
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
    octx.fillStyle = outlineColor || '#090c12';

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
    const outlined = outlineColor === false ? rawCanvas : addOutline(rawCanvas, outlineColor || '#0a0e16');
    sprites[key] = outlined;
  }

  // Operator specs (16x16 logical grid)
  const OP_SPECS = {
    // 6 Leads
    silverash: { hair: '#e2e8f0', hair2: '#94a3b8', eyes: '#38bdf8', skin: '#f8dfd0', coat: '#1e293b', trim: '#cbd5e1', pants: '#0f172a', accent: '#38bdf8', ears: 'cat', earCol: '#cbd5e1', weapon: 'sword', wpCol: '#e0f2fe', cloak: true },
    amiya:     { hair: '#6b4226', hair2: '#4a2c18', eyes: '#22d3ee', skin: '#fae4d7', coat: '#0f172a', trim: '#22d3ee', pants: '#1e293b', accent: '#22d3ee', ears: 'bunny', earCol: '#6b4226', weapon: 'orb', wpCol: '#22d3ee', scarf: '#14b8a6' },
    chen:      { hair: '#1e3a8a', hair2: '#172554', eyes: '#ef4444', skin: '#fae4d7', coat: '#f97316', trim: '#f8fafc', pants: '#0f172a', accent: '#38bdf8', ears: 'horns', earCol: '#f59e0b', weapon: 'watergun', wpCol: '#38bdf8' },
    surtr:     { hair: '#dc2626', hair2: '#7f1d1d', eyes: '#facc15', skin: '#fae4d7', coat: '#1c1917', trim: '#ef4444', pants: '#09090b', accent: '#fb923c', ears: 'horns', earCol: '#450a0a', weapon: 'greatsword', wpCol: '#f97316', longHair: true },
    wisadel:   { hair: '#f1f5f9', hair2: '#cbd5e1', eyes: '#e11d48', skin: '#fae4d7', coat: '#1f2937', trim: '#e11d48', pants: '#0f172a', accent: '#facc15', ears: 'horns', earCol: '#b91c1c', weapon: 'launcher', wpCol: '#e11d48', longHair: true },
    mlynar:    { hair: '#eab308', hair2: '#a16207', eyes: '#fef08a', skin: '#f5d9c6', coat: '#334155', trim: '#facc15', pants: '#0f172a', accent: '#fef08a', ears: 'horse', earCol: '#ca8a04', weapon: 'sword', wpCol: '#fde047', cloak: true },

    // 18 Supports
    exusiai:    { hair: '#dc2626', hair2: '#991b1b', eyes: '#facc15', skin: '#fae4d7', coat: '#18181b', trim: '#ef4444', pants: '#27272a', accent: '#f87171', halo: '#fef08a', weapon: 'gun', wpCol: '#94a3b8' },
    eyja:       { hair: '#f4a261', hair2: '#c2410c', eyes: '#ef4444', skin: '#fae4d7', coat: '#f8fafc', trim: '#f97316', pants: '#292524', accent: '#fb923c', ears: 'ram', earCol: '#78350f', weapon: 'staff', wpCol: '#fb923c', longHair: true },
    hoshiguma:  { hair: '#15803d', hair2: '#14532d', eyes: '#facc15', skin: '#f5d9c6', coat: '#1e293b', trim: '#22c55e', pants: '#0f172a', accent: '#4ade80', ears: 'oni', earCol: '#16a34a', weapon: 'shield', wpCol: '#22c55e' },
    saria:      { hair: '#e2e8f0', hair2: '#cbd5e1', eyes: '#eab308', skin: '#f5d9c6', coat: '#f8fafc', trim: '#eab308', pants: '#1e293b', accent: '#fde047', ears: 'horns', earCol: '#475569', weapon: 'shield', wpCol: '#facc15' },
    texas:      { hair: '#1e293b', hair2: '#0f172a', eyes: '#f59e0b', skin: '#fae4d7', coat: '#312e81', trim: '#818cf8', pants: '#0f172a', accent: '#f59e0b', ears: 'wolf', earCol: '#334155', weapon: 'sword', wpCol: '#fb923c', longHair: true },
    ptilopsis:  { hair: '#e2e8f0', hair2: '#94a3b8', eyes: '#2dd4bf', skin: '#fae4d7', coat: '#f8fafc', trim: '#2dd4bf', pants: '#334155', accent: '#2dd4bf', ears: 'owl', earCol: '#cbd5e1', weapon: 'staff', wpCol: '#5eead4' },
    goldenglow: { hair: '#f9a8d4', hair2: '#ec4899', eyes: '#22d3ee', skin: '#fae4d7', coat: '#f8fafc', trim: '#f472b6', pants: '#334155', accent: '#f472b6', ears: 'cat', earCol: '#f472b6', weapon: 'orb', wpCol: '#f472b6', longHair: true },
    skalter:    { hair: '#e2e8f0', hair2: '#cbd5e1', eyes: '#fb7185', skin: '#fae4d7', coat: '#881337', trim: '#fbbf24', pants: '#1f2937', accent: '#fb7185', weapon: 'staff', wpCol: '#fb7185', longHair: true, cloak: true },
    lappland:   { hair: '#cbd5e1', hair2: '#64748b', eyes: '#38bdf8', skin: '#f5dfd2', coat: '#1e293b', trim: '#94a3b8', pants: '#0f172a', accent: '#e2e8f0', ears: 'wolf', earCol: '#94a3b8', weapon: 'sword', wpCol: '#e2e8f0' },
    mudrock:    { hair: '#f1f5f9', hair2: '#cbd5e1', eyes: '#f59e0b', skin: '#fae4d7', coat: '#44403c', trim: '#a8a29e', pants: '#1c1917', accent: '#f59e0b', ears: 'horns', earCol: '#57534e', weapon: 'hammer', wpCol: '#a8a29e' },
    suzuran:    { hair: '#fef08a', hair2: '#eab308', eyes: '#22c55e', skin: '#fae4d7', coat: '#f8fafc', trim: '#fde047', pants: '#334155', accent: '#fef08a', ears: 'fox', earCol: '#facc15', weapon: 'staff', wpCol: '#fde047', longHair: true },
    ifrit:      { hair: '#f97316', hair2: '#c2410c', eyes: '#facc15', skin: '#f5d9c6', coat: '#1f2937', trim: '#f97316', pants: '#111827', accent: '#fb923c', ears: 'horns', earCol: '#7c2d12', weapon: 'launcher', wpCol: '#f97316' },
    kaltsit:    { hair: '#d1d5db', hair2: '#9ca3af', eyes: '#10b981', skin: '#fae4d7', coat: '#1e293b', trim: '#10b981', pants: '#0f172a', accent: '#34d399', ears: 'cat', earCol: '#d1d5db', weapon: 'orb', wpCol: '#10b981', longHair: true },
    angelina:   { hair: '#b45309', hair2: '#78350f', eyes: '#fb923c', skin: '#fae4d7', coat: '#1e293b', trim: '#fb923c', pants: '#0f172a', accent: '#f97316', ears: 'fox', earCol: '#b45309', weapon: 'staff', wpCol: '#fb923c', longHair: true },
    mountain:   { hair: '#f8fafc', hair2: '#94a3b8', eyes: '#f59e0b', skin: '#e5cbb8', coat: '#1e293b', trim: '#f59e0b', pants: '#0f172a', accent: '#fbbf24', ears: 'cat', earCol: '#cbd5e1', weapon: 'fist', wpCol: '#f59e0b' },
    blaze:      { hair: '#1e293b', hair2: '#0f172a', eyes: '#38bdf8', skin: '#fae4d7', coat: '#18181b', trim: '#ef4444', pants: '#09090b', accent: '#f97316', ears: 'cat', earCol: '#1e293b', weapon: 'greatsword', wpCol: '#ef4444', longHair: true },
    thorns:     { hair: '#1e3a5f', hair2: '#0f172a', eyes: '#22d3ee', skin: '#c6997a', coat: '#0f172a', trim: '#06b6d4', pants: '#020617', accent: '#22d3ee', weapon: 'sword', wpCol: '#22d3ee', cloak: true },
    phantom:    { hair: '#334155', hair2: '#0f172a', eyes: '#e2e8f0', skin: '#f5dfd2', coat: '#09090b', trim: '#cbd5e1', pants: '#09090b', accent: '#94a3b8', ears: 'cat', earCol: '#334155', weapon: 'sword', wpCol: '#cbd5e1', cloak: true, scarf: '#dc2626' }
  };

  function drawOperator(spec) {
    const c = mkCanvas(16, 16);
    const ctx = c.getContext('2d');

    // Back cloak / long hair
    if (spec.cloak) {
      px(ctx, 4, 8, 8, 6, spec.coat);
      px(ctx, 3, 10, 10, 3, spec.hair2);
    }
    if (spec.longHair) {
      px(ctx, 4, 6, 8, 6, spec.hair2);
    }

    // Species ears / horns / halo
    if (spec.halo) {
      px(ctx, 5, 0, 6, 1, spec.halo);
      px(ctx, 4, 1, 1, 1, spec.halo);
      px(ctx, 11, 1, 1, 1, spec.halo);
    }
    if (spec.ears === 'bunny') {
      px(ctx, 5, 0, 2, 4, spec.earCol);
      px(ctx, 9, 0, 2, 4, spec.earCol);
      px(ctx, 5, 1, 1, 2, '#f9a8d4');
      px(ctx, 10, 1, 1, 2, '#f9a8d4');
    } else if (spec.ears === 'cat' || spec.ears === 'fox' || spec.ears === 'wolf' || spec.ears === 'owl') {
      px(ctx, 4, 1, 2, 3, spec.earCol);
      px(ctx, 10, 1, 2, 3, spec.earCol);
      px(ctx, 4, 0, 1, 2, spec.earCol);
      px(ctx, 11, 0, 1, 2, spec.earCol);
    } else if (spec.ears === 'horse') {
      px(ctx, 4, 0, 2, 3, spec.earCol);
      px(ctx, 10, 0, 2, 3, spec.earCol);
    } else if (spec.ears === 'horns' || spec.ears === 'ram' || spec.ears === 'oni') {
      px(ctx, 3, 1, 2, 2, spec.earCol);
      px(ctx, 11, 1, 2, 2, spec.earCol);
      px(ctx, 3, 0, 1, 1, spec.earCol);
      px(ctx, 12, 0, 1, 1, spec.earCol);
    }

    // Hair top
    px(ctx, 4, 3, 8, 3, spec.hair);
    px(ctx, 5, 2, 6, 1, spec.hair);
    px(ctx, 4, 6, 1, 2, spec.hair2);
    px(ctx, 11, 6, 1, 2, spec.hair2);

    // Face
    px(ctx, 5, 5, 6, 3, spec.skin);
    px(ctx, 6, 6, 1, 1, spec.eyes);
    px(ctx, 9, 6, 1, 1, spec.eyes);
    // Bangs
    px(ctx, 5, 4, 2, 1, spec.hair2);
    px(ctx, 9, 4, 2, 1, spec.hair2);

    // Scarf
    if (spec.scarf) {
      px(ctx, 5, 8, 6, 1, spec.scarf);
    }

    // Torso / outfit
    px(ctx, 4, 8, 8, 5, spec.coat);
    px(ctx, 5, 9, 6, 1, spec.trim);
    px(ctx, 7, 10, 2, 2, spec.accent);

    // Legs / boots
    px(ctx, 5, 13, 2, 2, spec.pants);
    px(ctx, 9, 13, 2, 2, spec.pants);

    // Weapon
    if (spec.weapon === 'sword') {
      px(ctx, 13, 3, 1, 8, spec.wpCol);
      px(ctx, 12, 9, 3, 1, spec.accent);
    } else if (spec.weapon === 'greatsword') {
      px(ctx, 12, 1, 2, 10, spec.wpCol);
      px(ctx, 11, 10, 4, 1, '#facc15');
    } else if (spec.weapon === 'gun' || spec.weapon === 'watergun' || spec.weapon === 'launcher') {
      px(ctx, 12, 8, 4, 2, spec.wpCol);
      px(ctx, 14, 9, 1, 2, '#334155');
    } else if (spec.weapon === 'shield') {
      px(ctx, 12, 6, 3, 7, spec.wpCol);
      px(ctx, 13, 7, 1, 5, '#0f172a');
    } else if (spec.weapon === 'staff') {
      px(ctx, 13, 2, 1, 12, '#78350f');
      px(ctx, 12, 1, 3, 3, spec.wpCol);
    } else if (spec.weapon === 'hammer') {
      px(ctx, 13, 4, 1, 9, '#57534e');
      px(ctx, 11, 2, 4, 3, spec.wpCol);
    } else if (spec.weapon === 'orb') {
      px(ctx, 13, 5, 2, 2, spec.wpCol);
      px(ctx, 12, 6, 1, 1, '#fff');
    } else if (spec.weapon === 'fist') {
      px(ctx, 12, 9, 3, 3, spec.wpCol);
      px(ctx, 1, 9, 3, 3, spec.wpCol);
    }

    return c;
  }

  function drawMon3tr() {
    const c = mkCanvas(16, 16);
    const ctx = c.getContext('2d');
    px(ctx, 4, 4, 8, 8, '#0f172a');
    px(ctx, 3, 2, 3, 4, '#10b981');
    px(ctx, 10, 2, 3, 4, '#10b981');
    px(ctx, 5, 6, 2, 2, '#34d399');
    px(ctx, 9, 6, 2, 2, '#34d399');
    px(ctx, 2, 9, 3, 4, '#10b981');
    px(ctx, 11, 9, 3, 4, '#10b981');
    px(ctx, 6, 11, 4, 3, '#065f46');
    return c;
  }

  function drawEnemy(id) {
    const c = mkCanvas(16, 16);
    const ctx = c.getContext('2d');
    switch (id) {
      case 'slug':
        px(ctx, 3, 9, 10, 4, '#ca8a04');
        px(ctx, 5, 7, 7, 3, '#facc15');
        px(ctx, 11, 8, 2, 2, '#fef08a');
        px(ctx, 2, 11, 2, 2, '#854d0e');
        break;
      case 'soldier':
        px(ctx, 5, 2, 6, 4, '#f8fafc');
        px(ctx, 6, 4, 4, 1, '#0f172a');
        px(ctx, 4, 6, 8, 6, '#64748b');
        px(ctx, 6, 7, 4, 1, '#f97316');
        px(ctx, 5, 12, 2, 3, '#1e293b');
        px(ctx, 9, 12, 2, 3, '#1e293b');
        px(ctx, 12, 5, 2, 6, '#94a3b8');
        break;
      case 'yeti_caster':
        px(ctx, 4, 2, 8, 5, '#e0f2fe');
        px(ctx, 6, 5, 4, 1, '#0284c7');
        px(ctx, 3, 7, 10, 7, '#0c4a6e');
        px(ctx, 6, 8, 4, 4, '#38bdf8');
        px(ctx, 13, 3, 1, 10, '#7dd3fc');
        px(ctx, 12, 2, 3, 2, '#e0f2fe');
        break;
      case 'heavy_defender':
        px(ctx, 3, 2, 10, 11, '#475569');
        px(ctx, 5, 3, 6, 3, '#facc15');
        px(ctx, 1, 5, 4, 9, '#1e293b');
        px(ctx, 2, 6, 2, 7, '#64748b');
        px(ctx, 5, 13, 2, 2, '#0f172a');
        px(ctx, 9, 13, 2, 2, '#0f172a');
        break;
      case 'sea_runner':
        px(ctx, 3, 6, 10, 5, '#9333ea');
        px(ctx, 2, 4, 4, 3, '#c084fc');
        px(ctx, 10, 7, 4, 2, '#22d3ee');
        px(ctx, 4, 11, 2, 3, '#581c87');
        px(ctx, 10, 11, 2, 3, '#581c87');
        break;
      case 'sea_floater':
        px(ctx, 4, 2, 8, 6, '#22d3ee');
        px(ctx, 5, 3, 6, 3, '#a855f7');
        px(ctx, 4, 8, 2, 5, '#7e22ce');
        px(ctx, 7, 8, 2, 6, '#22d3ee');
        px(ctx, 10, 8, 2, 5, '#7e22ce');
        break;
      case 'sea_reefer':
        px(ctx, 2, 4, 12, 9, '#581c87');
        px(ctx, 4, 2, 8, 4, '#a855f7');
        px(ctx, 5, 6, 2, 2, '#22d3ee');
        px(ctx, 9, 6, 2, 2, '#22d3ee');
        px(ctx, 4, 12, 3, 3, '#3b0764');
        px(ctx, 9, 12, 3, 3, '#3b0764');
        break;
      case 'sea_born':
        px(ctx, 4, 2, 8, 10, '#d8b4fe');
        px(ctx, 5, 5, 6, 2, '#581c87');
        px(ctx, 6, 6, 1, 1, '#22d3ee');
        px(ctx, 9, 6, 1, 1, '#22d3ee');
        px(ctx, 3, 12, 10, 2, '#7e22ce');
        break;
      case 'gunner':
        px(ctx, 5, 1, 6, 1, '#facc15');
        px(ctx, 5, 3, 6, 4, '#f8fafc');
        px(ctx, 6, 5, 4, 1, '#f59e0b');
        px(ctx, 4, 7, 8, 6, '#292524');
        px(ctx, 12, 7, 4, 2, '#fbbf24');
        px(ctx, 5, 13, 2, 2, '#0c0a09');
        px(ctx, 9, 13, 2, 2, '#0c0a09');
        break;
      case 'dessert_cart':
        px(ctx, 3, 6, 10, 6, '#fb7185');
        px(ctx, 4, 4, 8, 3, '#fef08a');
        px(ctx, 6, 2, 4, 2, '#fff');
        px(ctx, 4, 12, 3, 3, '#1e293b');
        px(ctx, 9, 12, 3, 3, '#1e293b');
        break;
      case 'notarial_knight':
        px(ctx, 4, 0, 8, 1, '#fef08a');
        px(ctx, 4, 2, 8, 5, '#f59e0b');
        px(ctx, 6, 4, 4, 1, '#fff');
        px(ctx, 3, 7, 10, 6, '#f8fafc');
        px(ctx, 1, 6, 3, 7, '#fbbf24');
        px(ctx, 5, 13, 2, 2, '#451a03');
        px(ctx, 9, 13, 2, 2, '#451a03');
        break;
      case 'artillery_sankta':
        px(ctx, 4, 1, 8, 1, '#facc15');
        px(ctx, 4, 3, 8, 4, '#ea580c');
        px(ctx, 3, 7, 10, 6, '#431407');
        px(ctx, 11, 4, 4, 5, '#f97316');
        px(ctx, 5, 13, 2, 2, '#1c1917');
        px(ctx, 9, 13, 2, 2, '#1c1917');
        break;
      case 'ink_spirit':
        px(ctx, 4, 4, 8, 8, '#064e3b');
        px(ctx, 5, 5, 6, 6, '#10b981');
        px(ctx, 6, 7, 1, 1, '#ecfdf5');
        px(ctx, 9, 7, 1, 1, '#ecfdf5');
        px(ctx, 5, 12, 2, 2, '#022c22');
        px(ctx, 9, 12, 2, 2, '#022c22');
        break;
      case 'vessel_ghost':
        px(ctx, 4, 2, 8, 10, '#dc2626');
        px(ctx, 5, 3, 6, 4, '#fef2f2');
        px(ctx, 6, 5, 1, 1, '#7f1d1d');
        px(ctx, 9, 5, 1, 1, '#7f1d1d');
        px(ctx, 3, 12, 10, 2, '#450a0a');
        break;
      case 'rock_crab':
        px(ctx, 2, 6, 12, 6, '#065f46');
        px(ctx, 4, 4, 8, 4, '#34d399');
        px(ctx, 1, 9, 2, 3, '#10b981');
        px(ctx, 13, 9, 2, 3, '#10b981');
        px(ctx, 5, 8, 2, 1, '#fef08a');
        px(ctx, 9, 8, 2, 1, '#fef08a');
        break;
      default: // free_phantom
        px(ctx, 4, 2, 8, 11, '#f1f5f9');
        px(ctx, 5, 3, 6, 5, '#0f172a');
        px(ctx, 6, 5, 1, 1, '#10b981');
        px(ctx, 9, 5, 1, 1, '#ef4444');
        break;
    }
    return c;
  }

  function drawBoss(id) {
    const c = mkCanvas(24, 24);
    const ctx = c.getContext('2d');
    if (id === 'frostnova') {
      px(ctx, 8, 0, 2, 6, '#e0f2fe');
      px(ctx, 14, 0, 2, 6, '#e0f2fe');
      px(ctx, 7, 5, 10, 5, '#f8fafc');
      px(ctx, 8, 8, 8, 3, '#fae4d7');
      px(ctx, 9, 9, 2, 1, '#0ea5e9');
      px(ctx, 13, 9, 2, 1, '#0ea5e9');
      px(ctx, 5, 11, 14, 10, '#0c4a6e');
      px(ctx, 7, 11, 10, 8, '#38bdf8');
      px(ctx, 9, 13, 6, 7, '#e0f2fe');
      px(ctx, 20, 3, 2, 19, '#7dd3fc');
      px(ctx, 19, 1, 4, 4, '#fff');
    } else if (id === 'patriot') {
      px(ctx, 4, 1, 4, 5, '#78350f');
      px(ctx, 16, 1, 4, 5, '#78350f');
      px(ctx, 6, 4, 12, 6, '#1c1917');
      px(ctx, 9, 7, 2, 1, '#f59e0b');
      px(ctx, 13, 7, 2, 1, '#f59e0b');
      px(ctx, 4, 10, 16, 11, '#292524');
      px(ctx, 6, 11, 12, 8, '#78350f');
      px(ctx, 1, 8, 5, 13, '#f59e0b');
      px(ctx, 2, 9, 3, 11, '#451a03');
      px(ctx, 20, 2, 2, 20, '#94a3b8');
      px(ctx, 19, 1, 4, 4, '#fbbf24');
    } else if (id === 'isharmla') {
      px(ctx, 5, 2, 14, 9, '#581c87');
      px(ctx, 7, 4, 10, 6, '#a855f7');
      px(ctx, 9, 6, 2, 2, '#22d3ee');
      px(ctx, 13, 6, 2, 2, '#22d3ee');
      px(ctx, 3, 10, 18, 6, '#3b0764');
      px(ctx, 4, 16, 3, 6, '#a855f7');
      px(ctx, 9, 16, 2, 7, '#22d3ee');
      px(ctx, 13, 16, 2, 7, '#22d3ee');
      px(ctx, 17, 16, 3, 6, '#a855f7');
    } else if (id === 'andoain') {
      px(ctx, 6, 0, 12, 2, '#fef08a');
      px(ctx, 7, 3, 10, 7, '#f8fafc');
      px(ctx, 9, 6, 6, 3, '#fae4d7');
      px(ctx, 10, 7, 1, 1, '#f59e0b');
      px(ctx, 13, 7, 1, 1, '#f59e0b');
      px(ctx, 5, 10, 14, 11, '#fffbeb');
      px(ctx, 8, 10, 8, 10, '#f59e0b');
      px(ctx, 1, 12, 5, 3, '#78350f');
      px(ctx, 18, 12, 5, 3, '#78350f');
    } else { // free
      px(ctx, 5, 1, 3, 5, '#ef4444');
      px(ctx, 16, 1, 3, 5, '#10b981');
      px(ctx, 6, 4, 12, 16, '#0f172a');
      px(ctx, 7, 5, 5, 14, '#10b981');
      px(ctx, 12, 5, 5, 14, '#ef4444');
      px(ctx, 9, 8, 2, 2, '#fff');
      px(ctx, 13, 8, 2, 2, '#fff');
      px(ctx, 4, 18, 16, 3, '#f8fafc');
    }
    return c;
  }

  function drawPropSprite(kind) {
    const c = mkCanvas(16, 16);
    const ctx = c.getContext('2d');
    if (kind === 'prop_crate') {
      px(ctx, 2, 2, 12, 12, '#78350f');
      px(ctx, 3, 3, 10, 10, '#b45309');
      px(ctx, 2, 2, 12, 2, '#facc15');
      px(ctx, 2, 12, 12, 2, '#facc15');
      px(ctx, 6, 6, 4, 4, '#fef08a');
    } else if (kind === 'pickup_chest') {
      px(ctx, 2, 4, 12, 9, '#b45309');
      px(ctx, 2, 4, 12, 4, '#f59e0b');
      px(ctx, 2, 8, 12, 1, '#fef08a');
      px(ctx, 7, 7, 2, 3, '#fff');
    } else if (kind === 'pickup_xp') {
      px(ctx, 7, 3, 2, 10, '#0284c7');
      px(ctx, 5, 5, 6, 6, '#38bdf8');
      px(ctx, 7, 6, 2, 4, '#e0f2fe');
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
    } else { // poi_drop
      px(ctx, 3, 2, 10, 4, '#38bdf8');
      px(ctx, 5, 6, 6, 7, '#f8fafc');
      px(ctx, 6, 7, 4, 4, '#0284c7');
      px(ctx, 7, 8, 2, 2, '#facc15');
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
          // Snow patches
          if (r > 0.68 && r < 0.78) px(ctx, x + 1, y + 1, 6, 5, 'rgba(224,242,254,0.22)');
          if (r < 0.06) px(ctx, x, y, 4, 4, 'rgba(250,204,21,0.18)');
        }
      }
      // Subtle road seam lines
      px(ctx, 0, 62, 128, 2, 'rgba(15,23,42,0.55)');
      px(ctx, 62, 0, 2, 128, 'rgba(15,23,42,0.55)');
      for (let i = 0; i < 128; i += 32) {
        px(ctx, i + 4, 62, 12, 2, 'rgba(250,204,21,0.24)');
      }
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
      // Warm marble checkerboard mosaic
      for (let y = 0; y < 128; y += 32) {
        for (let x = 0; x < 128; x += 32) {
          const alt = ((x / 32) + (y / 32)) % 2 === 0;
          px(ctx, x, y, 32, 32, alt ? '#36302b' : '#2b2622');
          px(ctx, x, y, 32, 1, 'rgba(245,158,11,0.2)');
          px(ctx, x, y, 1, 32, 'rgba(245,158,11,0.2)');
          if (alt) px(ctx, x + 13, y + 13, 6, 6, 'rgba(250,204,21,0.14)');
        }
      }
    } else { // yan
      px(ctx, 0, 0, 128, 128, '#172622');
      for (let y = 0; y < 128; y += step) {
        for (let x = 0; x < 128; x += step) {
          const r = hash2(x, y, 4);
          if (r < 0.25) px(ctx, x, y, step, step, '#1e322c');
          else if (r > 0.85) px(ctx, x, y, step, step, '#233b33');
          if (r > 0.72 && r < 0.77) px(ctx, x, y + 3, 8, 2, 'rgba(52,211,153,0.16)');
        }
      }
      // Faint vermilion seal stamp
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
      px(ctx, 0, 0, 64, 64, '#44403c');
      px(ctx, 0, 0, 64, 6, '#f59e0b');
      px(ctx, 0, 58, 64, 6, '#f59e0b');
      for (let x = 0; x < 64; x += 32) {
        px(ctx, x + 4, 12, 24, 40, '#57534e');
        px(ctx, x + 12, 16, 8, 32, '#292524');
      }
    } else {
      px(ctx, 0, 0, 64, 64, '#1b1433');
      for (let y = 0; y < 64; y += 16) {
        for (let x = 0; x < 64; x += 16) {
          const r = hash2(x, y, 9);
          px(ctx, x + 1, y + 1, 14, 14, r > 0.5 ? '#2e1065' : '#1e1b4b');
          if (r > 0.72) px(ctx, x + 4, y + 4, 6, 6, '#7e22ce');
        }
      }
    }
    return c;
  }

  function drawDecorChunk(ctx, mapId, cx, cy, chunkSize) {
    const r = hash2(cx, cy, mapId.length * 17);
    if (r < 0.32) return;
    const x = cx * chunkSize + Math.floor(hash2(cx, cy, 11) * (chunkSize - 40)) + 20;
    const y = cy * chunkSize + Math.floor(hash2(cx, cy, 23) * (chunkSize - 40)) + 20;

    ctx.save();
    if (mapId === 'chernobog') {
      // Snow-covered pine or concrete rubble
      px(ctx, x - 4, y + 6, 8, 8, '#451a03');
      px(ctx, x - 14, y - 4, 28, 12, '#0f2d22');
      px(ctx, x - 10, y - 14, 20, 12, '#164e3d');
      px(ctx, x - 8, y - 14, 16, 4, '#e0f2fe');
      px(ctx, x - 12, y - 4, 10, 3, '#e0f2fe');
    } else if (mapId === 'iberia') {
      // Bioluminescent coral pillar
      px(ctx, x - 10, y - 6, 20, 18, '#3b0764');
      px(ctx, x - 6, y - 12, 12, 10, '#7e22ce');
      px(ctx, x - 3, y - 10, 6, 4, '#22d3ee');
    } else if (mapId === 'laterano') {
      // Golden brazier / marble pillar base
      px(ctx, x - 12, y - 12, 24, 24, '#44403c');
      px(ctx, x - 9, y - 9, 18, 18, '#57534e');
      px(ctx, x - 4, y - 4, 8, 8, '#facc15');
    } else {
      // Ink-wash bamboo cluster
      px(ctx, x - 6, y - 14, 4, 24, '#059669');
      px(ctx, x + 2, y - 18, 4, 28, '#10b981');
      px(ctx, x - 12, y - 10, 8, 4, '#34d399');
      px(ctx, x + 4, y - 14, 8, 4, '#6ee7b7');
    }
    ctx.restore();
  }

  function init() {
    if (initialized) return;
    initialized = true;

    const D = window.ARK.DATA;

    // Generate Operators
    Object.keys(OP_SPECS).forEach((id) => {
      registerSprite(`op_${id}`, drawOperator(OP_SPECS[id]));
    });
    registerSprite('enemy_mon3tr', drawMon3tr(), '#052e16');

    // Generate Enemies
    Object.keys(D.ENEMIES).forEach((id) => {
      registerSprite(`enemy_${id}`, drawEnemy(id));
    });

    // Generate Bosses
    Object.keys(D.BOSSES).forEach((id) => {
      registerSprite(`boss_${id}`, drawBoss(id));
    });

    // Generate Props & Pickups
    ['prop_crate', 'pickup_chest', 'pickup_xp', 'pickup_ingot', 'pickup_med', 'pickup_magnet', 'pickup_nuke', 'poi_drop'].forEach((k) => {
      registerSprite(k, drawPropSprite(k));
    });

    // Generate Map Tiles & Walls
    Object.keys(D.MAPS).forEach((id) => {
      mapTiles[id] = buildMapTile(id);
      wallTiles[id] = buildWallTile(id);
    });
  }

  function resolveKey(key) {
    if (sprites[key]) return key;
    const m = /^op_([a-z0-9_]+)_(?:avatar|cutin|sprite)$/.exec(key);
    if (m && sprites[`op_${m[1]}`]) return `op_${m[1]}`;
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
      const scaled = scaleUp(sprites[rk], rk.startsWith('boss_') ? 4 : 6);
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
    _opSpecIds: () => Object.keys(OP_SPECS)
  };
})();
