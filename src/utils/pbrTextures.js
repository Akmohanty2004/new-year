import * as THREE from 'three';

const textureCache = new Map();

function seededNoise(x, y, seed = 13) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x, y, seed = 13) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = seededNoise(ix, iy, seed);
  const b = seededNoise(ix + 1, iy, seed);
  const c = seededNoise(ix, iy + 1, seed);
  const d = seededNoise(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, octaves = 3, seed = 13) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * smoothNoise(x * freq, y * freq, seed + i * 19);
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

function heightToNormalCanvas(heightData, size, strength = 2.0) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;

      const dx = (heightData[y * size + xp] - heightData[y * size + xm]) * strength;
      const dy = (heightData[yp * size + x] - heightData[ym * size + x]) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz);

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function createCanvasTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function getMarbleTextures(variant = 'obsidian', repeat = 2) {
  const key = `marble-${variant}-${repeat}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 256;
  const colorCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  colorCanvas.width = roughCanvas.width = size;
  colorCanvas.height = roughCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const cImg = cCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  const isLight = variant === 'carrara';

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * 4.5;
      const v = (y / size) * 4.5;
      const n = fbm(u, v, 3, 29);
      const vein = Math.pow(Math.max(0, 1 - Math.abs(Math.sin((u + v * 0.7 + n * 3.2) * 2.1))), 5.0);
      const idx = (y * size + x) * 4;
      height[y * size + x] = n * 0.3 + vein * 0.15;

      if (isLight) {
        const base = 232 - n * 24;
        cImg.data[idx] = Math.round(base - vein * 65);
        cImg.data[idx + 1] = Math.round(base - vein * 68);
        cImg.data[idx + 2] = Math.round(base - vein * 55);
      } else {
        const base = 26 + n * 18;
        cImg.data[idx] = Math.round(base + vein * 88);
        cImg.data[idx + 1] = Math.round(base + vein * 64);
        cImg.data[idx + 2] = Math.round(base + 8 + vein * 30);
      }
      cImg.data[idx + 3] = 255;

      const rVal = Math.round(isLight ? 72 + n * 42 : 138 + n * 40 - vein * 25);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rVal;
      rImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normalCanvas = heightToNormalCanvas(height, size, 1.3);

  const result = {
    map: createCanvasTex(colorCanvas, repeat, repeat, true),
    roughnessMap: createCanvasTex(roughCanvas, repeat, repeat, false),
    normalMap: createCanvasTex(normalCanvas, repeat, repeat, false),
  };
  textureCache.set(key, result);
  return result;
}

export function getGroundTerrainTextures(repeat = 10) {
  const key = `terrain-soil-${repeat}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 256;
  const colorCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  colorCanvas.width = roughCanvas.width = size;
  colorCanvas.height = roughCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const cImg = cCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * 8;
      const v = (y / size) * 8;
      const n = fbm(u, v, 3, 103);
      const moss = fbm(u * 1.8, v * 1.8, 3, 211);
      const pebble = seededNoise(x, y, 77);
      const h = n * 0.65 + moss * 0.25 + pebble * 0.1;
      height[y * size + x] = h;
      const idx = (y * size + x) * 4;

      const mossMix = Math.max(0, Math.min(1, (moss - 0.42) * 2.8));
      const earthR = 32 + n * 24 + pebble * 10;
      const earthG = 26 + n * 18 + pebble * 8;
      const earthB = 20 + n * 12;

      const mossR = 20 + n * 16;
      const mossG = 46 + moss * 26;
      const mossB = 26 + n * 12;

      cImg.data[idx] = Math.round(earthR * (1 - mossMix) + mossR * mossMix);
      cImg.data[idx + 1] = Math.round(earthG * (1 - mossMix) + mossG * mossMix);
      cImg.data[idx + 2] = Math.round(earthB * (1 - mossMix) + mossB * mossMix);
      cImg.data[idx + 3] = 255;

      const rv = Math.round(205 + pebble * 35);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normalCanvas = heightToNormalCanvas(height, size, 2.8);

  const result = {
    map: createCanvasTex(colorCanvas, repeat, repeat, true),
    roughnessMap: createCanvasTex(roughCanvas, repeat, repeat, false),
    normalMap: createCanvasTex(normalCanvas, repeat, repeat, false),
  };
  textureCache.set(key, result);
  return result;
}

export function getBarkTextures(tint = 'forest', repeatX = 2, repeatY = 3) {
  const key = `bark-${tint}-${repeatX}-${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const height = new Float32Array(size * size);

  const isCherry = tint === 'cherry';

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * 14;
      const v = (y / size) * 3.2;
      const ridge = fbm(u, v, 3, 71);
      const h = ridge * 0.72 + Math.sin(u * 3.4 + ridge * 3.8) * 0.16;
      height[y * size + x] = h;
      const idx = (y * size + x) * 4;

      if (isCherry) {
        img.data[idx] = Math.round(58 + h * 44);
        img.data[idx + 1] = Math.round(34 + h * 28);
        img.data[idx + 2] = Math.round(40 + h * 24);
      } else {
        img.data[idx] = Math.round(38 + h * 36);
        img.data[idx + 1] = Math.round(30 + h * 30);
        img.data[idx + 2] = Math.round(25 + h * 22);
      }
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const normalCanvas = heightToNormalCanvas(height, size, 3.6);

  const result = {
    map: createCanvasTex(colorCanvas, repeatX, repeatY, true),
    normalMap: createCanvasTex(normalCanvas, repeatX, repeatY, false),
  };
  textureCache.set(key, result);
  return result;
}

export function getLeafTexture(isSakura = false) {
  const key = `leaf-alpha-${isSakura ? 'sakura' : 'forest'}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  if (isSakura) {
    // Cluster of 4 delicate blossom petals on one alpha card
    const petals = [
      [64, 34, 0, 26, 20],
      [94, 62, 1.3, 24, 19],
      [64, 92, 0.2, 25, 20],
      [34, 62, -1.2, 24, 19],
    ];
    petals.forEach(([px, py, rot, rx, ry], idx) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
      g.addColorStop(0, idx % 2 === 0 ? '#ffeaf2' : '#ffd1e3');
      g.addColorStop(1, '#f499be');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  } else {
    // Realistic pointed leaf cluster on an alpha-masked card
    const leaves = [
      [64, 52, 0, 22, 46],
      [42, 68, -0.55, 18, 38],
      [86, 68, 0.55, 18, 38],
    ];
    leaves.forEach(([lx, ly, rot, rx, ry]) => {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      const g = ctx.createLinearGradient(0, -ry, 0, ry);
      g.addColorStop(0, '#4a7a56');
      g.addColorStop(0.5, '#2b5239');
      g.addColorStop(1, '#1a3625');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -ry);
      ctx.quadraticCurveTo(rx, -ry * 0.2, rx * 0.85, ry * 0.35);
      ctx.quadraticCurveTo(0, ry, 0, ry);
      ctx.quadraticCurveTo(0, ry, -rx * 0.85, ry * 0.35);
      ctx.quadraticCurveTo(-rx, -ry * 0.2, 0, -ry);
      ctx.fill();
      ctx.strokeStyle = 'rgba(130, 185, 140, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -ry * 0.8);
      ctx.lineTo(0, ry * 0.85);
      ctx.stroke();
      ctx.restore();
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getNightSkyEquirectTexture() {
  const key = 'night-sky-equirect';
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const v = 1 - y / (h - 1); // 1 = zenith, 0 = nadir
    const elev = Math.max(0, (v - 0.45) / 0.55);
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;

      // Zenith -> Mid -> Horizon atmospheric gradient
      let r = 24 * (1 - elev) + 6 * elev;
      let g = 22 * (1 - elev) + 12 * elev;
      let b = 46 * (1 - elev) + 32 * elev;

      // Pre-baked diagonal Milky Way band
      const bandCenter = 0.5 + Math.sin(u * Math.PI * 2) * 0.18;
      const bandDist = Math.abs(elev - bandCenter);
      const bandMask = Math.exp(-bandDist * bandDist * 26) * Math.max(0, Math.min(1, elev * 3));
      const dust = fbm(u * 10, elev * 8, 3, 193);
      const rift = fbm(u * 18, elev * 14, 2, 241);
      const mw = bandMask * dust * (0.4 + 0.6 * rift);

      r += mw * 36;
      g += mw * 42;
      b += mw * 72;

      img.data[idx] = Math.min(255, Math.round(r));
      img.data[idx + 1] = Math.min(255, Math.round(g));
      img.data[idx + 2] = Math.min(255, Math.round(b));
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getCloudLayerTexture() {
  const key = 'night-cloud-layer';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Seamless periodic coordinates using sin/cos mapping or blended fbm
      const u = (x / size) * 4;
      const v = (y / size) * 4;
      const n = fbm(u, v, 3, 317);
      const alpha = Math.max(0, Math.min(1, (n - 0.48) * 2.4));
      const idx = (y * size + x) * 4;
      img.data[idx] = 135;
      img.data[idx + 1] = 155;
      img.data[idx + 2] = 205;
      img.data[idx + 3] = Math.round(alpha * 95);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getMoonTexture() {
  const key = 'lunar-surface';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * 5;
      const v = (y / size) * 5;
      const maria = fbm(u, v, 4, 151);
      const craters = fbm(u * 3.4, v * 3.4, 3, 277);
      const shade = 190 + maria * 55 - (1 - craters) * 28;
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.min(255, Math.round(shade * 1.0));
      img.data[idx + 1] = Math.min(255, Math.round(shade * 0.98));
      img.data[idx + 2] = Math.min(255, Math.round(shade * 0.93));
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getFaceSkinTexture(isAshis = true) {
  const key = `face-skin-${isAshis ? 'ashis' : 'kirti'}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Base warm natural South Asian skin tone gradient
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (isAshis) {
    baseGrad.addColorStop(0, '#c68d68');
    baseGrad.addColorStop(0.55, '#cb936e');
    baseGrad.addColorStop(1, '#b87f5d');
  } else {
    baseGrad.addColorStop(0, '#d5a17d');
    baseGrad.addColorStop(0.55, '#d9a784');
    baseGrad.addColorStop(1, '#c8926f');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle pore warmth & subsurface blush on cheeks and nose bridge
  const drawSoftGlow = (cx, cy, r, color) => {
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  };

  // Front face center aligns around u=0.5 (x=128) on sphere/lathe UV
  drawSoftGlow(106, 146, 26, isAshis ? 'rgba(182, 96, 82, 0.16)' : 'rgba(220, 108, 114, 0.24)');
  drawSoftGlow(150, 146, 26, isAshis ? 'rgba(182, 96, 82, 0.16)' : 'rgba(220, 108, 114, 0.24)');
  // Subtle forehead & nose bridge highlight
  drawSoftGlow(128, 92, 34, 'rgba(255, 224, 198, 0.16)');
  drawSoftGlow(128, 132, 16, 'rgba(255, 228, 204, 0.18)');
  // Eye socket soft ambient depth
  drawSoftGlow(111, 116, 16, 'rgba(92, 54, 42, 0.16)');
  drawSoftGlow(145, 116, 16, 'rgba(92, 54, 42, 0.16)');

  // Natural beard stubble & mustache shading for Ashis
  if (isAshis) {
    const beardGrad = ctx.createRadialGradient(128, 186, 10, 128, 178, 52);
    beardGrad.addColorStop(0, 'rgba(28, 22, 24, 0.72)');
    beardGrad.addColorStop(0.65, 'rgba(32, 24, 24, 0.45)');
    beardGrad.addColorStop(1, 'rgba(32, 24, 24, 0)');
    ctx.fillStyle = beardGrad;
    ctx.beginPath();
    ctx.ellipse(128, 184, 46, 38, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fine beard stubble micro-dots
    ctx.fillStyle = 'rgba(22, 18, 20, 0.42)';
    for (let i = 0; i < 420; i++) {
      const rx = 86 + seededNoise(i, 1, 7) * 84;
      const ry = 152 + seededNoise(i, 2, 11) * 58;
      const dx = (rx - 128) / 44;
      const dy = (ry - 182) / 36;
      if (dx * dx + dy * dy < 1.0 && !(Math.abs(rx - 128) < 16 && ry > 158 && ry < 172)) {
        ctx.fillRect(rx, ry, 1.3, 1.3);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getSkinPoreTextures() {
  const key = 'skin-micro-pores';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 128;
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const micro = fbm((x / size) * 20, (y / size) * 20, 2, 97);
      const pore = seededNoise(x, y, 51) * 0.25 + micro * 0.75;
      height[y * size + x] = pore * 0.3;
      const idx = (y * size + x) * 4;
      const rv = Math.round(115 + pore * 40);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }
  rCtx.putImageData(rImg, 0, 0);
  const normalCanvas = heightToNormalCanvas(height, size, 0.6);

  const result = {
    roughnessMap: createCanvasTex(roughCanvas, 3, 3, false),
    normalMap: createCanvasTex(normalCanvas, 3, 3, false),
  };
  textureCache.set(key, result);
  return result;
}

export function getFabricTextures(baseHex = '#1b243b', stripeHex = null, repeatX = 4, repeatY = 4) {
  const key = `fabric-${baseHex}-${stripeHex || 'none'}-${repeatX}-${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 128;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  if (stripeHex) {
    ctx.fillStyle = stripeHex;
    for (let x = 0; x < size; x += 16) {
      ctx.fillRect(x, 0, 5, size);
    }
  }

  const img = ctx.getImageData(0, 0, size, size);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const weave = ((x % 4 < 2) ^ (y % 4 < 2)) ? 0.85 : 0.25;
      height[y * size + x] = weave;
      const idx = (y * size + x) * 4;
      const shade = 0.93 + weave * 0.09;
      img.data[idx] = Math.min(255, Math.round(img.data[idx] * shade));
      img.data[idx + 1] = Math.min(255, Math.round(img.data[idx + 1] * shade));
      img.data[idx + 2] = Math.min(255, Math.round(img.data[idx + 2] * shade));
    }
  }
  ctx.putImageData(img, 0, 0);
  const normalCanvas = heightToNormalCanvas(height, size, 1.2);

  const result = {
    map: createCanvasTex(colorCanvas, repeatX, repeatY, true),
    normalMap: createCanvasTex(normalCanvas, repeatX, repeatY, false),
  };
  textureCache.set(key, result);
  return result;
}

/**
 * Architectural Glass Curtain-Wall & Warm Interior Depth Texture for Realistic Buildings.
 */
export function getArchitecturalGlassTextures(repeatX = 2, repeatY = 4) {
  const key = `arch-glass-${repeatX}-${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 256;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  const emissiveCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  colorCanvas.width = emissiveCanvas.width = roughCanvas.width = w;
  colorCanvas.height = emissiveCanvas.height = roughCanvas.height = h;

  const cCtx = colorCanvas.getContext('2d');
  const eCtx = emissiveCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');

  // Dark steel mullions & architectural spandrel bands
  cCtx.fillStyle = '#0c1322';
  cCtx.fillRect(0, 0, w, h);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#686868';
  rCtx.fillRect(0, 0, w, h);

  const cols = 8;
  const rows = 24;
  const cw = w / cols;
  const ch = h / rows;

  for (let r = 0; r < rows; r++) {
    // Structural spandrel divider every floor
    cCtx.fillStyle = '#141e33';
    cCtx.fillRect(0, r * ch, w, 4);
    rCtx.fillStyle = '#a0a0a0';
    rCtx.fillRect(0, r * ch, w, 4);

    const floorActivity = 0.22 + seededNoise(r, 11, 31) * 0.55;
    for (let c = 0; c < cols; c++) {
      const wx = c * cw + 3;
      const wy = r * ch + 5;
      const ww = cw - 5;
      const wh = ch - 7;

      // Reflective glass pane
      cCtx.fillStyle = '#17253f';
      cCtx.fillRect(wx, wy, ww, wh);
      rCtx.fillStyle = '#1f1f1f';
      rCtx.fillRect(wx, wy, ww, wh);

      const litSeed = seededNoise(c, r, 67);
      if (litSeed < floorActivity) {
        const roomTint = seededNoise(c + 5, r + 9, 101);
        const warmGlow =
          roomTint < 0.72
            ? `rgba(255, 212, 148, ${0.42 + roomTint * 0.45})`
            : roomTint < 0.9
            ? `rgba(182, 220, 255, ${0.35 + roomTint * 0.35})`
            : `rgba(255, 190, 210, 0.45)`;

        const grad = eCtx.createLinearGradient(wx, wy, wx, wy + wh);
        grad.addColorStop(0, warmGlow);
        grad.addColorStop(0.75, warmGlow);
        grad.addColorStop(1, 'rgba(20, 24, 38, 0.25)');
        eCtx.fillStyle = grad;
        eCtx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);

        cCtx.fillStyle = warmGlow;
        cCtx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
      }
    }
  }

  const result = {
    map: createCanvasTex(colorCanvas, repeatX, repeatY, true),
    emissiveMap: createCanvasTex(emissiveCanvas, repeatX, repeatY, true),
    roughnessMap: createCanvasTex(roughCanvas, repeatX, repeatY, false),
  };
  textureCache.set(key, result);
  return result;
}
