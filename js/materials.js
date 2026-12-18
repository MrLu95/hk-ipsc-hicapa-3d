import * as THREE from 'three';

/**
 * High-Resolution PBR Material Studio for IPSC CNC Aluminum, Stainless Steel,
 * TiN Gold, Cerakote, Rainbow Iridescent Oil-Slick, Carbon Fiber &
 * Authentic CNC 2011 Grip Patterns (Limcat Tri-Node Geodesic CNC, GSB INF NEXUS,
 * GSB VULCAN Dimples, 25-LPI Pyramid Checkering, Tree Bark Stippling).
 */

export const FINISH_PRESETS = [
  { id: 'matte_black',     nameZh: '磨砂黑 Cerakote',   hex: '#262b34', metalness: 0.36, roughness: 0.56 },
  { id: 'gloss_black',     nameZh: '亮黑陽極電鍍',       hex: '#202630', metalness: 0.86, roughness: 0.22 },
  { id: 'brushed_silver',  nameZh: '拉絲不鏽鋼銀',       hex: '#d7dde5', metalness: 0.94, roughness: 0.24, texture: 'brushed' },
  { id: 'tin_gold',        nameZh: 'TiN 氮化鈦金',       hex: '#e0b13a', metalness: 0.96, roughness: 0.16 },
  { id: 'anodized_red',    nameZh: '陽極電鍍紅',         hex: '#c91f2e', metalness: 0.88, roughness: 0.26 },
  { id: 'anodized_blue',   nameZh: '陽極寶石藍',         hex: '#2864c8', metalness: 0.86, roughness: 0.28 },
  { id: 'anodized_purple', nameZh: '陽極魅惑紫',         hex: '#7b32c4', metalness: 0.88, roughness: 0.26 },
  { id: 'anodized_green',  nameZh: '陽極翡翠綠',         hex: '#19995a', metalness: 0.86, roughness: 0.28 },
  { id: 'anodized_orange', nameZh: '陽極烈焰橙',         hex: '#e65b17', metalness: 0.86, roughness: 0.27 },
  { id: 'anodized_pink',   nameZh: '陽極櫻花粉',         hex: '#e04f96', metalness: 0.84, roughness: 0.28 },
  { id: 'gunmetal_grey',   nameZh: '鈦灰 Gunmetal',     hex: '#575f6b', metalness: 0.85, roughness: 0.32, texture: 'brushed' },
  { id: 'rose_gold',       nameZh: '玫瑰金 Rose Gold',   hex: '#d69083', metalness: 0.93, roughness: 0.20 },
  { id: 'copper_bronze',   nameZh: '戰術古銅 Bronze',    hex: '#a86939', metalness: 0.90, roughness: 0.28 },
  { id: 'fde_tan',         nameZh: '沙色 FDE Cerakote',  hex: '#9e8867', metalness: 0.20, roughness: 0.72 },
  { id: 'white_storm',     nameZh: '極地白 Cerakote',    hex: '#e8ecf0', metalness: 0.18, roughness: 0.45 },
  { id: 'rainbow_oil',     nameZh: '彩鈦彩虹鍍層',       hex: '#4a558c', metalness: 0.96, roughness: 0.14, iridescence: 1.0 },
  { id: 'carbon_fiber',    nameZh: '碳纖維織紋',         hex: '#22262c', metalness: 0.45, roughness: 0.34, texture: 'carbon' },
];

const textureCache = {};

function makeCanvasTexture(key, width, height, generatorFn, repeatX = 1, repeatY = 1, isColor = false, anisotropy = 8) {
  if (textureCache[key]) return textureCache[key];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  generatorFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  textureCache[key] = tex;
  return tex;
}

/**
 * Convert a tileable grayscale height canvas into a crisp Tangent-Space Normal Map
 * using 3x3 Sobel derivatives (with wrap-around sampling for seamless tiling!).
 */
function heightCanvasToNormalTexture(key, heightCanvas, strength = 3.2, repeatX = 1, repeatY = 1) {
  if (textureCache[key]) return textureCache[key];
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d');
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t  = sample(x,     y - 1);
      const tr = sample(x + 1, y - 1);
      const l  = sample(x - 1, y);
      const r  = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b  = sample(x,     y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);

      const nx = -dX * strength;
      const ny = dY * strength;
      const nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);

      const idx = (y * w + x) * 4;
      dst[idx]     = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);

  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  textureCache[key] = tex;
  return tex;
}

/**
 * Convert a grayscale height canvas into a subtle ambient-occlusion cavity albedo multiplier map
 * (raised machined tops stay bright white = 255; deep CNC milled grooves softly darken to ~165-190).
 */
function heightCanvasToCavityTexture(key, heightCanvas, minShade = 172, repeatX = 1, repeatY = 1) {
  if (textureCache[key]) return textureCache[key];
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  for (let i = 0; i < src.length; i += 4) {
    const t = src[i] / 255; // 0 = deepest groove, 1 = flat machined top
    // Smooth curve so tops stay pure bright white and only recessed grooves darken subtly
    const shade = Math.round(minShade + (255 - minShade) * Math.pow(t, 0.55));
    dst[i] = shade;
    dst[i + 1] = shade;
    dst[i + 2] = shade;
    dst[i + 3] = 255;
  }
  outCtx.putImageData(outImg, 0, 0);

  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache[key] = tex;
  return tex;
}

export function getBrushedTexture() {
  return makeCanvasTexture('brushed', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      const v = 114 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, w, 1);
    }
    for (let i = 0; i < 360; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const len = 24 + Math.random() * 80;
      const v = 92 + Math.floor(Math.random() * 72);
      ctx.fillStyle = `rgba(${v},${v},${v},0.32)`;
      ctx.fillRect(x, y, len, 1);
    }
  }, 3, 3);
}

/**
 * Authentic Limcat Custom 2011 CNC Aluminum Geodesic Tri-Node Grip Pattern!
 * Modeled directly from reference photo:
 * - Seamless 30°-oriented equilateral triangular lattice (vertical straight milled channels
 *   + ±30° diagonal milled channels separating alternating left/right raised triangular islands)
 * - Circular CNC-milled node pocket at every 6-way vertex with a crisp raised central circular dot
 * - Crisp CNC beveled edges rendered via a 1024x1024 heightmap -> Tangent-Space Normal Map + Cavity AO Map!
 */
export function getLimcatTriTextures() {
  const normKey = 'limcat_tri_norm_v2';
  const cavKey  = 'limcat_tri_cav_v2';
  if (textureCache[normKey] && textureCache[cavKey]) {
    return { normalMap: textureCache[normKey], cavityMap: textureCache[cavKey] };
  }

  // Aspect-correct seamless tile:
  // Vertical vertex pitch = dy, horizontal column pitch = dx = dy * sqrt(3)/2.
  // Choose cols = 8 (must be even for seamless stagger), rows = 7 -> ratio = (8 * 0.866025) / 7 = 0.9897 (~1.0 square!)
  const size = 1024;
  const cols = 8;
  const rows = 7;
  const dx = size / cols;
  const dy = size / rows;

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const ctx = heightCanvas.getContext('2d');

  // Raised flat machined top surface = white (#ffffff)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  // Build vertex lattice (padded outside [0..size] so strokes wrap seamlessly across tile borders!)
  const vertices = [];
  for (let c = -2; c <= cols + 2; c++) {
    const colOffset = (c & 1) ? 0.5 : 0;
    for (let r = -2; r <= rows + 2; r++) {
      vertices.push({
        c,
        r,
        x: c * dx,
        y: (r + colOffset) * dy,
      });
    }
  }

  // Helper to stroke all lattice edges (vertical + ±30° diagonals) with layered widths for realistic CNC V-chamfer profile!
  const drawLatticeChannels = (lineW, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let c = -1; c <= cols + 1; c++) {
      const colOff = (c & 1) ? 0.5 : 0;
      const nextOff = ((c + 1) & 1) ? 0.5 : 0;
      for (let r = -1; r <= rows + 1; r++) {
        const x0 = c * dx;
        const y0 = (r + colOff) * dy;

        // 1) Vertical straight groove down to (c, r+1)
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0, y0 + dy);

        // 2) Two ±30° diagonal grooves to the next column (c+1)
        const x1 = (c + 1) * dx;
        // Connect to the two nearest staggered vertices in c+1
        const rBase = (c & 1) ? r : r - 1;
        const y1a = (rBase + nextOff) * dy;
        const y1b = (rBase + 1 + nextOff) * dy;
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1a);
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1b);
      }
    }
    ctx.stroke();
  };

  // Multi-pass CNC beveled groove cross-section (soft outer shoulder -> steep wall -> flat milled trough)
  drawLatticeChannels(dx * 0.145, '#d4d4d4');
  drawLatticeChannels(dx * 0.112, '#868686');
  drawLatticeChannels(dx * 0.082, '#343434');
  drawLatticeChannels(dx * 0.056, '#141414');

  // At every 6-way vertex: carve circular CNC node pocket + crisp raised central island dot!
  const outerPocketR = dx * 0.215;
  const innerDotR    = dx * 0.086;

  for (const v of vertices) {
    // Beveled circular pocket wall (smooth radial ramp for clean CNC chamfer highlight)
    const pGrad = ctx.createRadialGradient(v.x, v.y, outerPocketR * 0.55, v.x, v.y, outerPocketR * 1.15);
    pGrad.addColorStop(0.0, '#121212');
    pGrad.addColorStop(0.55, '#181818');
    pGrad.addColorStop(0.78, '#7a7a7a');
    pGrad.addColorStop(0.95, '#dfdfdf');
    pGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(v.x, v.y, outerPocketR * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Raised circular island pin right in the center of the node pocket!
    const dGrad = ctx.createRadialGradient(v.x, v.y, innerDotR * 0.35, v.x, v.y, innerDotR * 1.35);
    dGrad.addColorStop(0.0, '#fafafa');
    dGrad.addColorStop(0.55, '#e8e8e8');
    dGrad.addColorStop(0.80, '#6a6a6a');
    dGrad.addColorStop(1.0, 'rgba(20,20,20,0)');
    ctx.fillStyle = dGrad;
    ctx.beginPath();
    ctx.arc(v.x, v.y, innerDotR * 1.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle fine micro-blasted anodized bead grain across surface
  ctx.fillStyle = 'rgba(128,128,128,0.03)';
  for (let i = 0; i < 4500; i++) {
    const gx = Math.random() * size;
    const gy = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  const normalMap = heightCanvasToNormalTexture(normKey, heightCanvas, 3.6, 1, 1);
  const cavityMap = heightCanvasToCavityTexture(cavKey, heightCanvas, 158, 1, 1);
  return { normalMap, cavityMap };
}

/**
 * Authentic 25-LPI CNC Pyramid Diamond Checkering for the separate Backstrap Mainspring Housing (MSH)!
 * Matches the crisp fine knurled/checkered backstrap visible on the rear spine of the reference photo.
 */
export function getCheckeringTextures() {
  const normKey = 'msh_checkering_norm_v1';
  const cavKey  = 'msh_checkering_cav_v1';
  if (textureCache[normKey] && textureCache[cavKey]) {
    return { normalMap: textureCache[normKey], cavityMap: textureCache[cavKey] };
  }

  const size = 256;
  const cells = 12; // 12x12 crisp diamond pyramids per tile
  const step = size / cells;

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const ctx = heightCanvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // 45° rotated diamond grid coordinates
      const u = (x + y) / step;
      const v = (x - y) / step;
      const fu = Math.abs((u - Math.floor(u)) - 0.5) * 2; // 0 at groove, 1 at ridge
      const fv = Math.abs((v - Math.floor(v)) - 0.5) * 2;
      // Pyramid height = min(1 - fu, 1 - fv), slightly flat-topped like real CNC 25-LPI checkering
      const raw = Math.min(1 - fu, 1 - fv);
      const h = Math.min(1.0, raw * 1.18);
      const val = Math.round(h * 255);
      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const normalMap = heightCanvasToNormalTexture(normKey, heightCanvas, 4.2, 2.2, 5.2);
  const cavityMap = heightCanvasToCavityTexture(cavKey, heightCanvas, 148, 2.2, 5.2);
  return { normalMap, cavityMap };
}

/**
 * High-Density Full-Wrap 25-LPI CNC Square/Diamond Grid Checkering (matching the Limcat RazorCat dark billet grip photo!)
 */
export function getFullCheckeredGripTextures() {
  const normKey = 'limcat_full_checkered_norm_v1';
  const cavKey  = 'limcat_full_checkered_cav_v1';
  if (textureCache[normKey] && textureCache[cavKey]) {
    return { normalMap: textureCache[normKey], cavityMap: textureCache[cavKey] };
  }

  const size = 512;
  const cells = 28; // Ultra-crisp fine CNC micro-checkering grid
  const step = size / cells;
  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const ctx = hc.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Orthogonal fine 25-LPI billet pyramid checkering (horizontal + vertical milled V-grooves)
      const fx = Math.abs(((x % step) / step) - 0.5) * 2;
      const fy = Math.abs(((y % step) / step) - 0.5) * 2;
      const raw = Math.min(1 - fx, 1 - fy);
      const h = Math.min(1.0, raw * 1.32);
      const val = Math.round(h * 255);
      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const normalMap = heightCanvasToNormalTexture(normKey, hc, 4.4, 1.3, 1.3);
  const cavityMap = heightCanvasToCavityTexture(cavKey, hc, 152, 1.3, 1.3);
  return { normalMap, cavityMap };
}

/**
 * Limcat Optic Mount CNC Gold/Accent Geometric Tri-Hex Engraving Texture
 * (Matches the subtle engraved geometric lattice on the silver Limcat side bridge mount!)
 */
export function getOpticMountLatticeTexture(baseHex, accentHex = '#d9b566') {
  const key = `optic_lattice_${baseHex}_${accentHex}`;
  return makeCanvasTexture(key, 512, 512, (ctx, w, h) => {
    const baseCol = new THREE.Color(baseHex);
    const accCol = new THREE.Color(accentHex);
    ctx.fillStyle = `#${baseCol.getHexString()}`;
    ctx.fillRect(0, 0, w, h);

    // Subtle horizontal brushed CNC finish lines
    for (let y = 0; y < h; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
      ctx.fillRect(0, y, w, 1);
    }

    // Subtle geometric triangular-hex lattice engraving across the bridge body
    const cols = 6;
    const rows = 5;
    const dx = w / cols;
    const dy = h / rows;

    ctx.save();
    ctx.strokeStyle = `rgba(${Math.round(accCol.r * 255)},${Math.round(accCol.g * 255)},${Math.round(accCol.b * 255)},0.58)`;
    ctx.fillStyle   = `rgba(${Math.round(accCol.r * 255)},${Math.round(accCol.g * 255)},${Math.round(accCol.b * 255)},0.18)`;
    ctx.lineWidth = 3.2;

    for (let c = -1; c <= cols + 1; c++) {
      const colOff = (c & 1) ? 0.5 : 0;
      const nextOff = ((c + 1) & 1) ? 0.5 : 0;
      for (let r = -1; r <= rows + 1; r++) {
        const x0 = c * dx;
        const y0 = (r + colOff) * dy;
        const x1 = (c + 1) * dx;
        const rBase = (c & 1) ? r : r - 1;
        const y1a = (rBase + nextOff) * dy;
        const y1b = (rBase + 1 + nextOff) * dy;

        // Filled subtle alternating gold facets
        if ((c + r) % 2 === 0) {
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1a);
          ctx.lineTo(x1, y1b);
          ctx.closePath();
          ctx.fill();
        }
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0, y0 + dy);
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1a);
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1b);
        ctx.stroke();
      }
    }
    ctx.restore();
  }, 1, 1, true);
}

/**
 * Authentic J.K. ARMY Tree Bark Stippling vertical carved texture (upgraded to 512px normal map!)
 */
export function getTreeBarkTexture() {
  const normKey = 'treebark_norm_v2';
  if (textureCache[normKey]) return textureCache[normKey];

  const size = 512;
  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const ctx = hc.getContext('2d');
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 28 + Math.random() * 68;
    const thick = 2.0 + Math.random() * 4.4;
    const sway = (Math.random() - 0.5) * 10;
    const bright = Math.random() > 0.45;
    ctx.strokeStyle = bright ? 'rgba(235,235,235,0.68)' : 'rgba(18,18,18,0.85)';
    ctx.lineWidth = thick;
    ctx.lineCap = 'round';
    // Tile wrap vertically & horizontally
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (x + ox < -80 || x + ox > size + 80 || y + oy < -80 || y + oy > size + 80) continue;
        ctx.beginPath();
        ctx.moveTo(x + ox, y + oy);
        ctx.quadraticCurveTo(x + ox + sway, y + oy + len * 0.5, x + ox + (Math.random() - 0.5) * 5, y + oy + len);
        ctx.stroke();
      }
    }
  }
  return heightCanvasToNormalTexture(normKey, hc, 2.6, 2.2, 1.5);
}

/**
 * Authentic Gunsmith Bros VULCAN CNC spherical dimple grid (upgraded to 512px Normal + Cavity Map!)
 */
export function getVulcanDimpleTextures() {
  const normKey = 'vulcan_dimple_norm_v2';
  const cavKey  = 'vulcan_dimple_cav_v2';
  if (textureCache[normKey] && textureCache[cavKey]) {
    return { normalMap: textureCache[normKey], cavityMap: textureCache[cavKey] };
  }

  const size = 512;
  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const ctx = hc.getContext('2d');
  ctx.fillStyle = '#f2f2f2';
  ctx.fillRect(0, 0, size, size);

  const cols = 10;
  const rows = 12;
  const dx = size / cols;
  const dy = size / rows;
  const r = Math.min(dx, dy) * 0.44;
  for (let row = -1; row <= rows + 1; row++) {
    for (let col = -1; col <= cols + 1; col++) {
      const cx = (col + (row % 2 === 0 ? 0 : 0.5)) * dx;
      const cy = row * dy;
      const grad = ctx.createRadialGradient(cx, cy, r * 0.06, cx, cy, r);
      grad.addColorStop(0.0, '#101010');
      grad.addColorStop(0.62, '#585858');
      grad.addColorStop(0.88, '#d4d4d4');
      grad.addColorStop(1.0, '#f2f2f2');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const normalMap = heightCanvasToNormalTexture(normKey, hc, 3.2, 1.8, 1.4);
  const cavityMap = heightCanvasToCavityTexture(cavKey, hc, 168, 1.8, 1.4);
  return { normalMap, cavityMap };
}

export function getVulcanDimpleTexture() {
  return getVulcanDimpleTextures().normalMap;
}

/**
 * Authentic Gunsmith Bros INF NEXUS interlocking bio-wave CNC cutout + glitter grip sandpaper!
 * Upgraded to 512px Color + Tangent-Space Normal Map!
 */
export function getNexusGripTextures(baseHex, insertHex) {
  const keyColor = `nexus_col_v2_${baseHex}_${insertHex}`;
  const keyNorm  = 'nexus_norm_v2';

  const drawNexus = (ctx, w, h, mode) => {
    const baseCol = new THREE.Color(baseHex);
    const insCol = new THREE.Color(insertHex);

    if (mode === 'color') {
      ctx.fillStyle = `#${baseCol.getHexString()}`;
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.fillStyle = '#f0f0f0';
      ctx.fillRect(0, 0, w, h);
    }

    const cols = 8;
    const rows = 7;
    const dx = w / cols;
    const dy = h / rows;

    ctx.save();
    for (let r = -1; r <= rows + 1; r++) {
      for (let c = -1; c <= cols + 1; c++) {
        const cx = (c + (r % 2 === 0 ? 0 : 0.5)) * dx;
        const cy = (r + 0.5) * dy;

        const armLen = dx * 0.48;
        const nodeR = dx * 0.24;

        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const ang = (k * Math.PI * 2) / 3 + (r % 2 === 0 ? 0.3 : -0.3);
          const nx = cx + Math.cos(ang) * armLen;
          const ny = cy + Math.sin(ang) * armLen;
          ctx.moveTo(cx, cy);
          ctx.lineTo(nx, ny);
        }
        ctx.lineWidth = dx * 0.24;
        ctx.lineCap = 'round';
        ctx.strokeStyle = mode === 'color' ? `#${insCol.getHexString()}` : '#282828';
        ctx.stroke();

        for (let k = 0; k < 3; k++) {
          const ang = (k * Math.PI * 2) / 3 + (r % 2 === 0 ? 0.3 : -0.3);
          const nx = cx + Math.cos(ang) * armLen;
          const ny = cy + Math.sin(ang) * armLen;
          ctx.fillStyle = mode === 'color' ? `#${insCol.getHexString()}` : '#222222';
          ctx.beginPath();
          ctx.arc(nx, ny, nodeR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = mode === 'color' ? `#${baseCol.getHexString()}` : '#f0f0f0';
        ctx.beginPath();
        ctx.arc(cx, cy, nodeR * 0.58, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (mode === 'color') {
      const lighter = insCol.clone().offsetHSL(0, 0, 0.22);
      const darker = insCol.clone().offsetHSL(0, 0, -0.18);
      ctx.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 3600; i++) {
        const px = Math.random() * w;
        const py = Math.random() * h;
        ctx.fillStyle = Math.random() > 0.5
          ? `rgba(${Math.round(lighter.r * 255)},${Math.round(lighter.g * 255)},${Math.round(lighter.b * 255)},0.35)`
          : `rgba(${Math.round(darker.r * 255)},${Math.round(darker.g * 255)},${Math.round(darker.b * 255)},0.35)`;
        ctx.fillRect(px, py, 2, 2);
      }
    }
    ctx.restore();
  };

  const colorMap = makeCanvasTexture(keyColor, 512, 512, (ctx, w, h) => drawNexus(ctx, w, h, 'color'), 1.35, 1.0, true);
  let normalMap = textureCache[keyNorm];
  if (!normalMap) {
    const hc = document.createElement('canvas');
    hc.width = 512;
    hc.height = 512;
    drawNexus(hc.getContext('2d'), 512, 512, 'bump');
    normalMap = heightCanvasToNormalTexture(keyNorm, hc, 2.8, 1.35, 1.0);
  }
  return { colorMap, normalMap };
}

export function getStippleTexture() {
  return makeCanvasTexture('stipple', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#606060';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = 1.1 + Math.random() * 2.0;
      const bright = Math.random() > 0.45;
      ctx.fillStyle = bright ? 'rgba(220,220,220,0.55)' : 'rgba(25,25,25,0.65)';
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (0.5 + Math.random() * 1.1), Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 4, 3);
}

export function getSandpaperTexture() {
  return makeCanvasTexture('sandpaper', 128, 128, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 40 + Math.floor(Math.random() * 195);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, 6, 6);
}

export function getCarbonTexture() {
  return makeCanvasTexture('carbon', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1d2026';
    ctx.fillRect(0, 0, w, h);
    const cell = 16;
    for (let y = 0; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        const even = ((x / cell) + (y / cell)) % 2 === 0;
        const grad = ctx.createLinearGradient(x, y, x + cell, y + cell);
        if (even) {
          grad.addColorStop(0, '#3a404c');
          grad.addColorStop(0.5, '#1b1f26');
          grad.addColorStop(1, '#2f343f');
        } else {
          grad.addColorStop(0, '#181b21');
          grad.addColorStop(0.5, '#464d5b');
          grad.addColorStop(1, '#191c22');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, cell - 1, cell - 1);
      }
    }
  }, 6, 6, true);
}

export function getFinishPreset(id) {
  return FINISH_PRESETS.find((p) => p.id === id) || FINISH_PRESETS[0];
}

export function resolveSpecColorHex(spec) {
  if (typeof spec === 'string') return getFinishPreset(spec).hex;
  if (spec?.finishId === 'custom') return spec.customHex || '#c91f2e';
  return getFinishPreset(spec?.finishId || 'matte_black').hex;
}

function resolveMaterialSpec(spec, surfaceOverride = null) {
  let preset;
  let colorHex;
  let metalness;
  let roughness;
  let iridescence = 0;
  let texType = null;

  if (typeof spec === 'string') {
    preset = getFinishPreset(spec);
    colorHex = preset.hex;
    metalness = preset.metalness;
    roughness = preset.roughness;
    iridescence = preset.iridescence ?? 0;
    texType = preset.texture ?? null;
  } else {
    preset = getFinishPreset(spec?.finishId || 'matte_black');
    const isCustom = spec?.finishId === 'custom';
    colorHex = isCustom ? (spec.customHex || '#c91f2e') : preset.hex;
    metalness = isCustom ? (spec.metalness ?? 0.85) : preset.metalness;
    roughness = isCustom ? (spec.roughness ?? 0.28) : preset.roughness;
    iridescence = isCustom ? (spec.iridescence ?? 0) : (preset.iridescence ?? 0);
    texType = isCustom ? null : (preset.texture ?? null);
  }

  const activeTex = surfaceOverride || texType;
  if (activeTex === 'stipple' || activeTex === 'treebark') {
    metalness = Math.min(metalness, 0.20);
    roughness = Math.max(roughness, 0.76);
  } else if (activeTex === 'sandpaper') {
    metalness = 0.12;
    roughness = 0.92;
  } else if (activeTex === 'limcat_tri' || activeTex === 'limcat_checkered' || activeTex === 'msh_checkering') {
    // Crisp bead-blasted anodized CNC aluminum sheen
    roughness = Math.max(roughness, 0.28);
  }

  return { colorHex, metalness, roughness, iridescence, activeTex };
}

function applyTexturesToParams(target, activeTex, extra = null) {
  let map = null;
  let bumpMap = null;
  let bumpScale = 0;
  let normalMap = null;
  let normalScale = new THREE.Vector2(1, 1);

  if (activeTex === 'brushed') {
    bumpMap = getBrushedTexture();
    bumpScale = 0.012;
  } else if (activeTex === 'limcat_tri') {
    const { normalMap: nm, cavityMap } = getLimcatTriTextures();
    map = cavityMap;
    normalMap = nm;
    normalScale = new THREE.Vector2(1.45, 1.45);
  } else if (activeTex === 'limcat_checkered') {
    const { normalMap: nm, cavityMap } = getFullCheckeredGripTextures();
    map = cavityMap;
    normalMap = nm;
    normalScale = new THREE.Vector2(1.55, 1.55);
  } else if (activeTex === 'optic_lattice') {
    const baseHex = extra?.baseHex || '#d7dde5';
    const accentHex = extra?.accentHex || '#d9b566';
    map = getOpticMountLatticeTexture(baseHex, accentHex);
    bumpMap = getBrushedTexture();
    bumpScale = 0.01;
  } else if (activeTex === 'msh_checkering') {
    const { normalMap: nm, cavityMap } = getCheckeringTextures();
    map = cavityMap;
    normalMap = nm;
    normalScale = new THREE.Vector2(1.65, 1.65);
  } else if (activeTex === 'treebark') {
    normalMap = getTreeBarkTexture();
    normalScale = new THREE.Vector2(1.25, 1.25);
  } else if (activeTex === 'vulcan_dimple') {
    const { normalMap: nm, cavityMap } = getVulcanDimpleTextures();
    map = cavityMap;
    normalMap = nm;
    normalScale = new THREE.Vector2(1.35, 1.35);
  } else if (activeTex === 'nexus_wave') {
    const baseHex = extra?.baseHex || '#1c1f24';
    const insertHex = extra?.insertHex || '#e0b13a';
    const { colorMap, normalMap: nm } = getNexusGripTextures(baseHex, insertHex);
    map = colorMap;
    normalMap = nm;
    normalScale = new THREE.Vector2(1.15, 1.15);
  } else if (activeTex === 'stipple') {
    bumpMap = getStippleTexture();
    bumpScale = 0.055;
  } else if (activeTex === 'sandpaper') {
    bumpMap = getSandpaperTexture();
    bumpScale = 0.06;
  } else if (activeTex === 'carbon') {
    map = getCarbonTexture();
    bumpMap = getCarbonTexture();
    bumpScale = 0.02;
  }

  target.map = map;
  target.bumpMap = bumpMap;
  target.bumpScale = bumpScale;
  target.normalMap = normalMap;
  if (target.normalScale && target.normalScale.copy) {
    target.normalScale.copy(normalScale);
  } else {
    target.normalScale = normalScale;
  }
}

export function createPartMaterial(spec, surfaceOverride = null, extra = null) {
  const { colorHex, metalness, roughness, iridescence, activeTex } = resolveMaterialSpec(spec, surfaceOverride);
  const useWhiteTint = activeTex === 'nexus_wave' || activeTex === 'optic_lattice';
  const params = {
    color: new THREE.Color(useWhiteTint ? '#ffffff' : colorHex),
    metalness: activeTex === 'nexus_wave' ? Math.max(0.45, metalness * 0.78) : metalness,
    roughness: activeTex === 'nexus_wave' ? Math.max(0.34, roughness) : roughness,
    envMapIntensity: 1.35,
  };
  applyTexturesToParams(params, activeTex, {
    baseHex: colorHex,
    insertHex: extra?.insertHex,
    accentHex: extra?.accentHex,
  });

  if (iridescence > 0) {
    params.iridescence = iridescence;
    params.iridescenceIOR = 1.42;
    params.iridescenceThicknessRange = [180, 640];
    return new THREE.MeshPhysicalMaterial(params);
  }
  return new THREE.MeshStandardMaterial(params);
}

export function updatePartMaterialInPlace(mat, spec, surfaceOverride = null, extra = null) {
  if (!mat) return false;
  const { colorHex, metalness, roughness, iridescence, activeTex } = resolveMaterialSpec(spec, surfaceOverride);
  const needsPhysical = iridescence > 0;
  const isPhysical = !!mat.isMeshPhysicalMaterial;
  if (needsPhysical !== isPhysical) {
    return false;
  }

  const prevHadMap = !!mat.map;
  const prevHadBump = !!mat.bumpMap;
  const prevHadNormal = !!mat.normalMap;

  const useWhiteTint = activeTex === 'nexus_wave' || activeTex === 'optic_lattice';
  mat.color.set(useWhiteTint ? '#ffffff' : colorHex);
  mat.metalness = activeTex === 'nexus_wave' ? Math.max(0.45, metalness * 0.78) : metalness;
  mat.roughness = activeTex === 'nexus_wave' ? Math.max(0.34, roughness) : roughness;
  applyTexturesToParams(mat, activeTex, {
    baseHex: colorHex,
    insertHex: extra?.insertHex,
    accentHex: extra?.accentHex,
  });

  if (
    prevHadMap !== !!mat.map ||
    prevHadBump !== !!mat.bumpMap ||
    prevHadNormal !== !!mat.normalMap ||
    activeTex === 'nexus_wave' ||
    activeTex === 'optic_lattice'
  ) {
    mat.needsUpdate = true;
  }
  return true;
}

export function mapJkColorToFinishId(colorLabel) {
  const c = (colorLabel || '').toLowerCase();
  if (c.includes('rainbow')) return 'rainbow_oil';
  if (c.includes('gold') || c.includes('brass') || c.includes('tin')) return 'tin_gold';
  if (c.includes('silver') || c.includes('stainless') || c.includes('chrome')) return 'brushed_silver';
  if (c.includes('red')) return 'anodized_red';
  if (c.includes('blue') || c.includes('sapphire')) return 'anodized_blue';
  if (c.includes('purple') || c.includes('violet')) return 'anodized_purple';
  if (c.includes('green')) return 'anodized_green';
  if (c.includes('orange')) return 'anodized_orange';
  if (c.includes('pink') || c.includes('magenta')) return 'anodized_pink';
  if (c.includes('grey') || c.includes('gray') || c.includes('titanium')) return 'gunmetal_grey';
  if (c.includes('bronze') || c.includes('copper')) return 'copper_bronze';
  if (c.includes('fde') || c.includes('tan')) return 'fde_tan';
  if (c.includes('glossy black')) return 'gloss_black';
  return 'matte_black';
}
