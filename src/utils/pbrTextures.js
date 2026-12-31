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
        const base = 24 + n * 18;
        cImg.data[idx] = Math.round(base + vein * 92);
        cImg.data[idx + 1] = Math.round(base + vein * 68);
        cImg.data[idx + 2] = Math.round(base + 8 + vein * 32);
      }
      cImg.data[idx + 3] = 255;

      const rVal = Math.round(isLight ? 72 + n * 42 : 140 + n * 40 - vein * 25);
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
      const u = (x / size) * 12;
      const v = (y / size) * 3.5;
      const ridge = fbm(u, v, 3, 71);
      const h = ridge * 0.7 + Math.sin(u * 3.1 + ridge * 3.5) * 0.15;
      height[y * size + x] = h;
      const idx = (y * size + x) * 4;

      if (isCherry) {
        img.data[idx] = Math.round(56 + h * 42);
        img.data[idx + 1] = Math.round(32 + h * 26);
        img.data[idx + 2] = Math.round(38 + h * 24);
      } else {
        img.data[idx] = Math.round(36 + h * 36);
        img.data[idx + 1] = Math.round(28 + h * 30);
        img.data[idx + 2] = Math.round(24 + h * 22);
      }
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const normalCanvas = heightToNormalCanvas(height, size, 3.2);

  const result = {
    map: createCanvasTex(colorCanvas, repeatX, repeatY, true),
    normalMap: createCanvasTex(normalCanvas, repeatX, repeatY, false),
  };
  textureCache.set(key, result);
  return result;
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

export function getSkyscraperFacadeTexture() {
  const key = 'skyscraper-facade-v3';
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 128;
  const h = 256;
  const colorCanvas = document.createElement('canvas');
  const emissiveCanvas = document.createElement('canvas');
  colorCanvas.width = emissiveCanvas.width = w;
  colorCanvas.height = emissiveCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d');
  const eCtx = emissiveCanvas.getContext('2d');

  cCtx.fillStyle = '#091020';
  cCtx.fillRect(0, 0, w, h);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  for (let y = 6; y < h - 6; y += 10) {
    const floorLitProb = 0.35 + seededNoise(y, 7, 19) * 0.42;
    for (let x = 6; x < w - 6; x += 10) {
      cCtx.fillStyle = '#121d36';
      cCtx.fillRect(x, y, 6, 6);
      if (seededNoise(x, y, 41) < floorLitProb) {
        const tone = seededNoise(x, y, 83);
        const col =
          tone < 0.65
            ? `rgba(255, 220, 158, ${0.55 + tone * 0.4})`
            : tone < 0.88
            ? 'rgba(170, 215, 255, 0.68)'
            : 'rgba(255, 172, 200, 0.6)';
        eCtx.fillStyle = col;
        eCtx.fillRect(x + 1, y + 1, 5, 5);
        cCtx.fillStyle = col;
        cCtx.fillRect(x + 1, y + 1, 5, 5);
      }
    }
  }

  const result = {
    map: createCanvasTex(colorCanvas, 1, 1, true),
    emissiveMap: createCanvasTex(emissiveCanvas, 1, 1, true),
  };
  textureCache.set(key, result);
  return result;
}
