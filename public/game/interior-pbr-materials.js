'use strict';
(function(){
// Shared procedural PBR material & lightweight PMREM studio reflection library for Blood in the Bayou interiors.
// Zero external asset downloads, zero animation loops, cached per THREE instance for smooth mobile FPS.
const matCaches = new WeakMap();
const envCaches = new WeakMap();

function seeded(seed){
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function makeCanvas(w, h, draw){
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  draw(ctx, w, h);
  return c;
}

function canvasTex(T, canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}){
  if (!canvas) return null;
  const tex = new T.CanvasTexture(canvas);
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb && T.sRGBEncoding !== undefined) tex.encoding = T.sRGBEncoding;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function woodTextures(T, opts){
  const { base, mid, dark, light, planks = 0, slatGrooves = 0, seed = 11, w = 512, h = 256, repeatX = 1, repeatY = 1 } = opts;
  const rand = seeded(seed);
  const colorCanvas = makeCanvas(w, h, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    // Fine organic wood grain streaks
    for (let i = 0; i < 160; i++){
      const y = rand() * h;
      const amp = 2 + rand() * 7;
      ctx.strokeStyle = i % 3 === 0 ? dark : (i % 3 === 1 ? mid : light);
      ctx.globalAlpha = 0.16 + rand() * 0.22;
      ctx.lineWidth = 0.7 + rand() * 1.8;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.33, y + (rand() - 0.5) * amp, w * 0.66, y + (rand() - 0.5) * amp, w, y + (rand() - 0.5) * 3);
      ctx.stroke();
    }
    // Subtle wood knots
    ctx.globalAlpha = 0.22;
    for (let k = 0; k < 4; k++){
      const kx = rand() * w, ky = rand() * h, kr = 5 + rand() * 9;
      const g = ctx.createRadialGradient(kx, ky, 1, kx, ky, kr);
      g.addColorStop(0, dark);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(kx, ky, kr * 2.2, kr * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (planks > 0){
      const ph = h / planks;
      for (let p = 0; p < planks; p++){
        const y = Math.round(p * ph);
        ctx.fillStyle = p % 2 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
        ctx.fillRect(0, y, w, ph);
        ctx.fillStyle = 'rgba(20,12,6,0.58)';
        ctx.fillRect(0, y, w, 2);
        const sx = Math.round(((p * 173 + 61) % w));
        ctx.fillRect(sx, y, 2, ph);
      }
    }
    if (slatGrooves > 0){
      const gh = h / slatGrooves;
      for (let g = 0; g < slatGrooves; g++){
        const y = Math.round(g * gh);
        // Recessed shadowed T-track groove + metallic lip
        ctx.fillStyle = 'rgba(14,10,8,0.82)';
        ctx.fillRect(0, y, w, Math.max(3, Math.round(gh * 0.14)));
        ctx.fillStyle = 'rgba(155,162,168,0.42)';
        ctx.fillRect(0, y + Math.max(3, Math.round(gh * 0.14)), w, 2);
      }
    }
  });
  const bumpCanvas = makeCanvas(w, h, (ctx) => {
    ctx.fillStyle = '#888';
    ctx.fillRect(0, 0, w, h);
    const r2 = seeded(seed + 99);
    for (let i = 0; i < 140; i++){
      const y = r2() * h;
      ctx.strokeStyle = i % 2 ? '#6d6d6d' : '#a4a4a4';
      ctx.lineWidth = 0.8 + r2() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.35, y + (r2() - 0.5) * 4, w * 0.7, y + (r2() - 0.5) * 4, w, y);
      ctx.stroke();
    }
    if (planks > 0){
      const ph = h / planks;
      ctx.fillStyle = '#222';
      for (let p = 0; p < planks; p++){
        ctx.fillRect(0, Math.round(p * ph), w, 2);
      }
    }
    if (slatGrooves > 0){
      const gh = h / slatGrooves;
      ctx.fillStyle = '#181818';
      for (let g = 0; g < slatGrooves; g++){
        ctx.fillRect(0, Math.round(g * gh), w, Math.max(3, Math.round(gh * 0.15)));
      }
    }
  });
  return {
    map: canvasTex(T, colorCanvas, { repeatX, repeatY, srgb: true }),
    bumpMap: canvasTex(T, bumpCanvas, { repeatX, repeatY, srgb: false })
  };
}

function brushedMetalTextures(T, { base = '#2b343e', hi = '#505c68', lo = '#161c22', seed = 41 } = {}){
  const rand = seeded(seed);
  const c = makeCanvas(256, 128, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++){
      const y = rand() * h;
      ctx.strokeStyle = i % 2 ? hi : lo;
      ctx.globalAlpha = 0.12 + rand() * 0.16;
      ctx.lineWidth = 0.6 + rand() * 0.9;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + (rand() - 0.5) * 1.2);
      ctx.stroke();
    }
  });
  const b = makeCanvas(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    const r2 = seeded(seed + 7);
    for (let i = 0; i < 260; i++){
      const y = r2() * h;
      ctx.strokeStyle = i % 2 ? '#a2a2a2' : '#5e5e5e';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });
  return {
    map: canvasTex(T, c, { repeatX: 2, repeatY: 2, srgb: true }),
    bumpMap: canvasTex(T, b, { repeatX: 2, repeatY: 2, srgb: false })
  };
}

function tileFloorTextures(T, { tileA = '#c9bda8', tileB = '#bfb19a', grout = '#6b5f52', grid = 4, seed = 73, repeatX = 6, repeatY = 6 } = {}){
  const rand = seeded(seed);
  const c = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = grout;
    ctx.fillRect(0, 0, w, h);
    const s = w / grid;
    for (let gx = 0; gx < grid; gx++) for (let gy = 0; gy < grid; gy++){
      const x = gx * s + 3, y = gy * s + 3, sz = s - 6;
      ctx.fillStyle = (gx + gy) % 2 === 0 ? tileA : tileB;
      ctx.fillRect(x, y, sz, sz);
      // Subtle travertine mineral mottling
      for (let m = 0; m < 18; m++){
        const mx = x + rand() * sz, my = y + rand() * sz, mr = 6 + rand() * 18;
        ctx.fillStyle = m % 2 ? 'rgba(255,250,240,0.12)' : 'rgba(90,72,54,0.09)';
        ctx.beginPath();
        ctx.ellipse(mx, my, mr, mr * 0.45, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      // Slight bevel highlight on top/left tile edge
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y + sz); ctx.lineTo(x, y); ctx.lineTo(x + sz, y);
      ctx.stroke();
    }
  });
  const b = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#262626';
    ctx.fillRect(0, 0, w, h);
    const s = w / grid;
    for (let gx = 0; gx < grid; gx++) for (let gy = 0; gy < grid; gy++){
      ctx.fillStyle = '#c8c8c8';
      ctx.fillRect(gx * s + 4, gy * s + 4, s - 8, s - 8);
    }
  });
  return {
    map: canvasTex(T, c, { repeatX, repeatY, srgb: true }),
    bumpMap: canvasTex(T, b, { repeatX, repeatY, srgb: false })
  };
}

function plasterTextures(T, { base = '#dfd6c1', accent = '#cfc3a8', seed = 107, repeatX = 3, repeatY = 2 } = {}){
  const rand = seeded(seed);
  const c = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++){
      const x = rand() * w, y = rand() * h, r = 10 + rand() * 34;
      ctx.fillStyle = i % 2 ? accent : 'rgba(255,252,244,0.18)';
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const b = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    const r2 = seeded(seed + 13);
    for (let i = 0; i < 200; i++){
      ctx.fillStyle = i % 2 ? '#989898' : '#686868';
      ctx.fillRect(r2() * w, r2() * h, 4 + r2() * 14, 3 + r2() * 9);
    }
  });
  return {
    map: canvasTex(T, c, { repeatX, repeatY, srgb: true }),
    bumpMap: canvasTex(T, b, { repeatX, repeatY, srgb: false })
  };
}

function leafTexture(T, { base = '#2e6338', tip = '#528b48', vein = '#7ab064' } = {}){
  const c = makeCanvas(128, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, '#1e4426');
    grad.addColorStop(0.5, base);
    grad.addColorStop(1, tip);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Central midrib
    ctx.strokeStyle = vein;
    ctx.lineWidth = 3.2;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(w / 2, h);
    ctx.lineTo(w / 2, 6);
    ctx.stroke();
    // Branching lateral veins
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.5;
    for (let i = 1; i <= 9; i++){
      const y = h - i * (h / 10.5);
      for (const side of [-1, 1]){
        ctx.beginPath();
        ctx.moveTo(w / 2, y);
        ctx.quadraticCurveTo(w / 2 + side * w * 0.25, y - 10, w / 2 + side * w * 0.46, y - 24);
        ctx.stroke();
      }
    }
  });
  return canvasTex(T, c, { repeatX: 1, repeatY: 1, srgb: true });
}

function speckleTextures(T, { base = '#b35c3a', speckA = '#c9744f', speckB = '#8e4225', seed = 211 } = {}){
  const rand = seeded(seed);
  const c = makeCanvas(128, 128, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++){
      ctx.fillStyle = i % 2 ? speckA : speckB;
      ctx.globalAlpha = 0.25 + rand() * 0.3;
      ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2.5, 1 + rand() * 2.5);
    }
  });
  const b = makeCanvas(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    const r2 = seeded(seed + 5);
    for (let i = 0; i < 500; i++){
      ctx.fillStyle = i % 2 ? '#a5a5a5' : '#585858';
      ctx.fillRect(r2() * w, r2() * h, 2, 2);
    }
  });
  return {
    map: canvasTex(T, c, { repeatX: 2, repeatY: 2, srgb: true }),
    bumpMap: canvasTex(T, b, { repeatX: 2, repeatY: 2, srgb: false })
  };
}

function createStudioEnvironment(T, renderer){
  if (!renderer || !T || !T.PMREMGenerator) return null;
  if (envCaches.has(renderer)) return envCaches.get(renderer);
  try {
    const pmrem = new T.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader && pmrem.compileEquirectangularShader();
    const room = new T.Scene();
    room.background = new T.Color('#1d1915');
    // Warm interior studio dome gradient
    const domeGeo = new T.SphereGeometry(40, 24, 14);
    const pos = domeGeo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++){
      const k = (pos.getY(i) / 40 + 1) * 0.5;
      cols[i * 3]     = 0.16 + 0.42 * k;
      cols[i * 3 + 1] = 0.13 + 0.39 * k;
      cols[i * 3 + 2] = 0.10 + 0.35 * k;
    }
    domeGeo.setAttribute('color', new T.BufferAttribute(cols, 3));
    room.add(new T.Mesh(domeGeo, new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true })));
    // High-contrast warm overhead light panels & cool window bounce for crisp metallic/glass speculars
    const panels = [
      { pos: [0, 26, 0],     size: [28, 1.5, 16], color: '#fff7e8' },
      { pos: [20, 18, 14],   size: [14, 10, 1.5], color: '#ffe8c4' },
      { pos: [-22, 16, 12],  size: [16, 12, 1.5], color: '#dceeff' },
      { pos: [0, 15, -24],   size: [26, 8, 1.5],  color: '#fff0d6' },
      { pos: [0, 14, 24],    size: [22, 9, 1.5],  color: '#f5e4cb' },
      { pos: [0, -18, 0],    size: [36, 1.5, 36], color: '#4d3724' }
    ];
    for (const p of panels){
      const m = new T.Mesh(new T.BoxGeometry(...p.size), new T.MeshBasicMaterial({ color: p.color }));
      m.position.set(...p.pos);
      m.lookAt(0, 0, 0);
      room.add(m);
    }
    const target = pmrem.fromScene(room, 0.035);
    pmrem.dispose();
    domeGeo.dispose();
    const env = target.texture;
    envCaches.set(renderer, env);
    return env;
  } catch (e){
    return null;
  }
}

function ensureEnvironment(T, renderer, scene){
  if (!scene || !renderer || !T) return null;
  const env = createStudioEnvironment(T, renderer);
  if (env && scene.environment !== env){
    scene.environment = env;
  }
  return env;
}

function getMaterials(T){
  if (matCaches.has(T)) return matCaches.get(T);
  const gunmetalTex = brushedMetalTextures(T, { base: '#34424f', hi: '#6a7a8a', lo: '#182028', seed: 41 });
  const steelTex    = brushedMetalTextures(T, { base: '#9ca6ae', hi: '#cfd8df', lo: '#6d777f', seed: 53 });
  const brassTex    = brushedMetalTextures(T, { base: '#c5993e', hi: '#efd07f', lo: '#8c6520', seed: 67 });
  const walnutTex   = woodTextures(T, { base: '#623a1f', mid: '#784829', dark: '#3e2110', light: '#8f5c38', seed: 19, repeatX: 1, repeatY: 1 });
  const oakTex      = woodTextures(T, { base: '#8d5f36', mid: '#a27144', dark: '#5e3b1e', light: '#bc8c5b', planks: 4, seed: 23, repeatX: 2, repeatY: 2 });
  const slatTex     = woodTextures(T, { base: '#9c7349', mid: '#b2875b', dark: '#6d4c2c', light: '#c79f72', slatGrooves: 8, seed: 31, repeatX: 4, repeatY: 3 });
  const plankFloor  = woodTextures(T, { base: '#a57f54', mid: '#b69065', dark: '#735332', light: '#c7a47a', planks: 6, seed: 37, repeatX: 5, repeatY: 5 });
  const tileTex     = tileFloorTextures(T, { tileA: '#cfc2ac', tileB: '#c3b49c', grout: '#665b4e', grid: 4, seed: 73, repeatX: 7, repeatY: 7 });
  const plasterTex  = plasterTextures(T, { base: '#e5decb', accent: '#d2c8ae', seed: 107, repeatX: 3, repeatY: 2 });
  const wainscotTex = woodTextures(T, { base: '#3d5a49', mid: '#476855', dark: '#294033', light: '#577b66', planks: 6, seed: 113, repeatX: 4, repeatY: 1 });
  const terraTex    = speckleTextures(T, { base: '#b65b38', speckA: '#cc744d', speckB: '#8e4022', seed: 211 });
  const soilTex     = speckleTextures(T, { base: '#2c2017', speckA: '#453528', speckB: '#18110c', seed: 223 });
  const velvetTex   = speckleTextures(T, { base: '#2c181a', speckA: '#3d2225', speckB: '#1c0f11', seed: 239 });
  const galvTex     = brushedMetalTextures(T, { base: '#8e989e', hi: '#bcc6cc', lo: '#646e74', seed: 251 });

  const makePhys = (opts) => T.MeshPhysicalMaterial ? new T.MeshPhysicalMaterial(opts) : new T.MeshStandardMaterial(opts);

  const M = {
    gunmetal: new T.MeshStandardMaterial({ color: '#ffffff', map: gunmetalTex.map, bumpMap: gunmetalTex.bumpMap, bumpScale: 0.015, metalness: 0.88, roughness: 0.20, envMapIntensity: 1.7 }),
    brushedSteel: new T.MeshStandardMaterial({ color: '#ffffff', map: steelTex.map, bumpMap: steelTex.bumpMap, bumpScale: 0.012, metalness: 0.90, roughness: 0.22, envMapIntensity: 1.5 }),
    brass: new T.MeshStandardMaterial({ color: '#ffffff', map: brassTex.map, bumpMap: brassTex.bumpMap, bumpScale: 0.01, metalness: 0.90, roughness: 0.24, envMapIntensity: 1.45 }),
    darkIron: new T.MeshStandardMaterial({ color: '#222629', metalness: 0.72, roughness: 0.42, envMapIntensity: 1.1 }),
    walnut: new T.MeshStandardMaterial({ color: '#ffffff', map: walnutTex.map, bumpMap: walnutTex.bumpMap, bumpScale: 0.03, metalness: 0.04, roughness: 0.42, envMapIntensity: 0.85 }),
    oak: new T.MeshStandardMaterial({ color: '#ffffff', map: oakTex.map, bumpMap: oakTex.bumpMap, bumpScale: 0.035, metalness: 0.02, roughness: 0.56, envMapIntensity: 0.75 }),
    slatwall: new T.MeshStandardMaterial({ color: '#ffffff', map: slatTex.map, bumpMap: slatTex.bumpMap, bumpScale: 0.06, metalness: 0.04, roughness: 0.58, envMapIntensity: 0.7 }),
    plankFloor: new T.MeshStandardMaterial({ color: '#ffffff', map: plankFloor.map, bumpMap: plankFloor.bumpMap, bumpScale: 0.04, metalness: 0.02, roughness: 0.55, envMapIntensity: 0.7 }),
    tileFloor: new T.MeshStandardMaterial({ color: '#ffffff', map: tileTex.map, bumpMap: tileTex.bumpMap, bumpScale: 0.05, metalness: 0.04, roughness: 0.44, envMapIntensity: 0.85 }),
    glass: makePhys({ color: '#d8f0f0', transparent: true, opacity: 0.14, depthWrite: false, roughness: 0.06, metalness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.05, reflectivity: 0.95, envMapIntensity: 1.65, side: T.DoubleSide }),
    opticLens: makePhys({ color: '#266d7a', roughness: 0.06, metalness: 0.35, clearcoat: 1.0, envMapIntensity: 1.8 }),
    velvet: new T.MeshStandardMaterial({ color: '#ffffff', map: velvetTex.map, bumpMap: velvetTex.bumpMap, bumpScale: 0.02, roughness: 0.94, metalness: 0.0 }),
    ammoOlive: new T.MeshStandardMaterial({ color: '#415038', roughness: 0.52, metalness: 0.32, envMapIntensity: 0.9 }),
    ammoRed: new T.MeshStandardMaterial({ color: '#9c2c24', roughness: 0.48, metalness: 0.05 }),
    ammoCream: new T.MeshStandardMaterial({ color: '#e6dcc2', roughness: 0.68, metalness: 0.0 }),
    plasterWall: new T.MeshStandardMaterial({ color: '#ffffff', map: plasterTex.map, bumpMap: plasterTex.bumpMap, bumpScale: 0.025, roughness: 0.76, metalness: 0.0 }),
    wainscot: new T.MeshStandardMaterial({ color: '#ffffff', map: wainscotTex.map, bumpMap: wainscotTex.bumpMap, bumpScale: 0.03, roughness: 0.56, metalness: 0.02 }),
    terracotta: new T.MeshStandardMaterial({ color: '#ffffff', map: terraTex.map, bumpMap: terraTex.bumpMap, bumpScale: 0.04, roughness: 0.82, metalness: 0.0 }),
    ceramicCream: makePhys({ color: '#ece6d8', roughness: 0.20, metalness: 0.02, clearcoat: 0.85, clearcoatRoughness: 0.12, envMapIntensity: 1.15 }),
    ceramicSage: makePhys({ color: '#84a699', roughness: 0.18, metalness: 0.02, clearcoat: 0.85, clearcoatRoughness: 0.12, envMapIntensity: 1.15 }),
    ceramicCharcoal: makePhys({ color: '#2b3335', roughness: 0.22, metalness: 0.08, clearcoat: 0.75, clearcoatRoughness: 0.15, envMapIntensity: 1.15 }),
    galvanized: new T.MeshStandardMaterial({ color: '#ffffff', map: galvTex.map, bumpMap: galvTex.bumpMap, bumpScale: 0.025, metalness: 0.78, roughness: 0.34, envMapIntensity: 1.25 }),
    soil: new T.MeshStandardMaterial({ color: '#ffffff', map: soilTex.map, bumpMap: soilTex.bumpMap, bumpScale: 0.07, roughness: 0.96, metalness: 0.0 }),
    warmGlow: new T.MeshBasicMaterial({ color: '#ffefc8' }),
    leaves: [
      new T.MeshStandardMaterial({ color: '#ffffff', map: leafTexture(T, { base: '#275c34', tip: '#448242', vein: '#6da85d' }), roughness: 0.44, metalness: 0.02, side: T.DoubleSide }),
      new T.MeshStandardMaterial({ color: '#ffffff', map: leafTexture(T, { base: '#3d7335', tip: '#6ca04d', vein: '#94c06c' }), roughness: 0.46, metalness: 0.02, side: T.DoubleSide }),
      new T.MeshStandardMaterial({ color: '#ffffff', map: leafTexture(T, { base: '#1e4838', tip: '#366f55', vein: '#5d9878' }), roughness: 0.40, metalness: 0.02, side: T.DoubleSide }),
      new T.MeshStandardMaterial({ color: '#ffffff', map: leafTexture(T, { base: '#587c44', tip: '#83a85f', vein: '#a9c983' }), roughness: 0.50, metalness: 0.02, side: T.DoubleSide })
    ],
    petals: {
      roseCrimson: new T.MeshStandardMaterial({ color: '#c42337', roughness: 0.48, metalness: 0.0, side: T.DoubleSide }),
      roseBlush:   new T.MeshStandardMaterial({ color: '#ec92a5', roughness: 0.50, metalness: 0.0, side: T.DoubleSide }),
      sunflower:   new T.MeshStandardMaterial({ color: '#f3ba1e', roughness: 0.52, metalness: 0.0, side: T.DoubleSide }),
      seedCenter:  new T.MeshStandardMaterial({ color: '#3b2110', roughness: 0.92, metalness: 0.0 }),
      magnolia:    new T.MeshStandardMaterial({ color: '#f8f3e6', roughness: 0.42, metalness: 0.0, side: T.DoubleSide }),
      hydrangea:   new T.MeshStandardMaterial({ color: '#7d92da', roughness: 0.54, metalness: 0.0, side: T.DoubleSide }),
      lavender:    new T.MeshStandardMaterial({ color: '#7c56b0', roughness: 0.56, metalness: 0.0, side: T.DoubleSide })
    }
  };
  matCaches.set(T, M);
  return M;
}

function framedSignTexture(T, title, subtitle, { bg = '#271c13', border = '#c89e52', fg = '#f7ecd3', sub = '#d5b982' } = {}){
  const c = makeCanvas(1024, 256, (ctx, w, h) => {
    // Rich brushed wood/enamel signboard backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, bg);
    grad.addColorStop(1, '#120d09');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Double brass/gold ornamental border
    ctx.strokeStyle = border;
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, w - 52, h - 52);
    // Corner rivets / flourishes
    ctx.fillStyle = border;
    for (const [cx, cy] of [[40, 40], [w - 40, 40], [40, h - 40], [w - 40, h - 40]]){
      ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 104px Georgia, serif';
    ctx.fillText(title, w / 2, subtitle ? 110 : 132, w - 120);
    if (subtitle){
      ctx.fillStyle = sub;
      ctx.font = '600 32px Georgia, serif';
      ctx.fillText(subtitle, w / 2, 188, w - 140);
    }
  });
  if (!c) return null;
  const tex = new T.CanvasTexture(c);
  if (T.sRGBEncoding !== undefined) tex.encoding = T.sRGBEncoding;
  tex.anisotropy = 4;
  return tex;
}

const api = { getMaterials, ensureEnvironment, createStudioEnvironment, framedSignTexture, woodTextures, brushedMetalTextures, tileFloorTextures };
if (typeof module !== 'undefined') module.exports = api;
if (typeof window !== 'undefined') window.level29InteriorPBR = api;
})();
