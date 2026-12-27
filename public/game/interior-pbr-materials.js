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


const castCaches = new WeakMap();

function castTexture(T, w, h, draw, srgb = true){
  return canvasTex(T, makeCanvas(w, h, draw), { srgb });
}

function scaledSurface(T, material, size = 32, grain = false){
  material.userData.pbrDetail = true;
  material.userData.castPBR = { size, grain };
  const key = 'cast-pbr-' + size + '-' + (grain ? 1 : 0);
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
#ifdef USE_UV
  vec2 castUV = uv;
  #ifdef USE_INSTANCING
    vec3 castSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    vec3 castN = abs(normal);
    vec2 castFace = castN.y > 0.5 ? castSize.xz : (castN.x > 0.5 ? castSize.zy : castSize.xy);
    castUV = uv * castFace / ${size.toFixed(3)};
    ${grain ? 'if (castFace.y > castFace.x) castUV = castUV.yx;' : ''}
    castUV += vec2(fract(instanceMatrix[3].x * 0.071 + instanceMatrix[3].z * 0.037), 0.0) * ${grain ? '1.0' : '0.0'};
  #endif
  vUv = (uvTransform * vec3(castUV, 1.0)).xy;
#endif
`);
  };
  material.customProgramCacheKey = () => key;
  return material;
}

function bakeCastUV(material, geo, matrix, i){
  const cfg = material && material.userData && material.userData.castPBR;
  const uv = geo.attributes.uv, nr = geo.attributes.normal;
  if (!cfg || !uv) return null;
  let u = uv.getX(i), v = uv.getY(i);
  if (geo.type !== 'BoxGeometry' || !nr) return [u, v];
  const e = matrix.elements;
  const gp = geo.parameters || { width: 1, height: 1, depth: 1 };
  const sx = Math.hypot(e[0], e[1], e[2]) * gp.width, sy = Math.hypot(e[4], e[5], e[6]) * gp.height, sz = Math.hypot(e[8], e[9], e[10]) * gp.depth;
  const nx = Math.abs(nr.getX(i)), ny = Math.abs(nr.getY(i));
  const a = ny > .5 ? sx : (nx > .5 ? sz : sx);
  const b = ny > .5 ? sz : sy;
  u *= a / cfg.size; v *= b / cfg.size;
  if (cfg.grain && b > a){ const t = u; u = v; v = t; }
  return [u, v];
}

function getCastMaterials(T, theme){
  if (!castCaches.has(T)) castCaches.set(T, new Map());
  const cache = castCaches.get(T);
  if (cache.has(theme)) return cache.get(theme);
  const P = getMaterials(T);
  const std = (name, opts = {}) => {
    const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .65, metalness: 0, envMapIntensity: .85, ...opts });
    m.name = 'Cast scene PBR · ' + theme + ' · ' + name;
    m.userData.pbrDetail = true;
    return m;
  };
  const surface = (name, tex, size, opts = {}, grain = false) => scaledSurface(T, std(name, {
    map: tex.map, bumpMap: tex.bumpMap || null, bumpScale: .025,
    roughnessMap: tex.roughnessMap || null, ...opts
  }), size, grain);
  const wood = (name, base, mid, dark, light, seed, size = 32, opts = {}) =>
    surface(name, woodTextures(T, { base, mid, dark, light, seed }), size, { roughness: .55, ...opts }, true);
  const metal = (name, base, hi, lo, seed, opts = {}) =>
    surface(name, brushedMetalTextures(T, { base, hi, lo, seed, }), 24, { metalness: .78, roughness: .3, envMapIntensity: 1.35, ...opts });
  const paint = (name, base, accent, seed, size = 32, opts = {}) =>
    surface(name, plasterTextures(T, { base, accent, seed, repeatX: 1, repeatY: 1 }), size, opts);

  let M;
  if (theme === 'market'){
    const tiles = tileFloorTextures(T, { tileA: '#b9a17e', tileB: '#a88e6b', grout: '#69543e', grid: 4, seed: 311, repeatX: 1, repeatY: 1 });
    M = {
      floor: surface('grouted ceramic floor', tiles, 36, { roughness: .48, envMapIntensity: .65 }),
      wood: wood('oak produce crates', '#8c6038', '#a57447', '#5b3b22', '#bd9060', 313, 24),
      walnut: wood('walnut trim', '#523522', '#65432b', '#352116', '#7c5536', 315, 28, { roughness: .43 }),
      steel: metal('brushed steel shelving', '#a5aaab', '#d0d3d0', '#777f80', 317),
      shelf: paint('enamel shelf panels', '#d8d2c1', '#c5bda9', 319, 20, { metalness: .28, roughness: .4 }),
      dark: metal('dark bronze fixtures', '#343b38', '#535c57', '#222825', 321, { metalness: .55, roughness: .43 }),
      wall: paint('warm plaster walls', '#d9cfb8', '#c7baa0', 323, 36, { roughness: .86 }),
      trim: wood('honey oak trim', '#a67b4c', '#b78c59', '#795532', '#c9a06d', 325, 28),
      ceiling: paint('ceiling panels', '#b9ae98', '#a99e88', 327, 24, { roughness: .82 }),
      white: std('ceramic labels', { color: '#eee5cf', roughness: .48 }),
      glass: P.glass,
      glow: new T.MeshBasicMaterial({ color: '#ffe2ad' }),
      food: surface('fresh produce', speckleTextures(T, { base: '#f2eee5', speckA: '#ffffff', speckB: '#b9aa91', seed: 329 }), 5, { roughness: .38 }),
      leaf: std('produce leaves', { color: '#527d36', roughness: .55 })
    };
    // Produce and packaging retain their original per-instance tint coordinates.
    M.food.onBeforeCompile = () => {};
    M.food.customProgramCacheKey = () => '';
    delete M.food.userData.castPBR;
  } else if (theme === 'hospital'){
    const rand = seeded(401);
    const terrazzo = castTexture(T, 512, 512, (c, w, h) => {
      c.fillStyle = '#c5ceca'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 6500; i++){
        c.fillStyle = ['#f4f3e9','#aab7b3','#8eaaa6','#c1b9a8','#e9e6da','#718b89'][i % 6];
        c.globalAlpha = .35 + rand() * .5;
        const x = rand() * w, y = rand() * h, r = .6 + rand() * 2.8;
        c.beginPath(); c.moveTo(x-r,y); c.lineTo(x,y-r*.7); c.lineTo(x+r,y-r*.1); c.lineTo(x+r*.4,y+r*.8); c.closePath(); c.fill();
      }
      c.globalAlpha = 1;
      c.strokeStyle = '#9caaa7'; c.lineWidth = 2;
      for (let i = 0; i <= 512; i += 256){
        c.beginPath(); c.moveTo(i,0); c.lineTo(i,512); c.moveTo(0,i); c.lineTo(512,i); c.stroke();
      }
    });
    const rough = castTexture(T, 256, 256, (c,w,h) => {
      c.fillStyle = '#d8d8d8'; c.fillRect(0,0,w,h);
      for(let i=0;i<1800;i++){const v=175+Math.floor(rand()*70);c.fillStyle='rgb('+v+','+v+','+v+')';c.fillRect(rand()*w,rand()*h,2,2);}
    }, false);
    M = {
      floor: surface('polished terrazzo', { map: terrazzo, roughnessMap: rough }, 32, { roughness: .28, metalness: .03, envMapIntensity: .85 }),
      wood: wood('reception oak', '#9b7650', '#ad875d', '#755537', '#c19c70', 403, 28, { roughness: .4 }),
      walnut: wood('reception walnut', '#654a35', '#76583f', '#463022', '#8c694b', 405, 28, { roughness: .42 }),
      steel: metal('brushed stainless fixtures', '#aeb8ba', '#dce2e1', '#828f92', 407, { metalness: .88, roughness: .24 }),
      white: paint('white laminate', '#e5e8e3', '#d5dcd7', 409, 28, { roughness: .38 }),
      cream: paint('ceiling and laminate', '#dce2df', '#cdd6d2', 411, 28, { roughness: .65 }),
      wall: paint('clinical sage walls', '#b8cbc5', '#a9bfb8', 413, 36, { roughness: .78 }),
      blue: paint('blue laminate', '#8eafb5', '#809fa6', 415, 28, { roughness: .43 }),
      navy: paint('deep teal panels', '#285568', '#234b5c', 417, 28, { roughness: .4 }),
      teal: paint('vinyl upholstery', '#477d80', '#3d7073', 419, 16, { roughness: .48 }),
      dark: metal('graphite fixtures', '#303d43', '#46545a', '#222c31', 421, { metalness: .45, roughness: .4 }),
      counter: surface('quartz countertop', speckleTextures(T, { base: '#e4e3da', speckA: '#ffffff', speckB: '#a9aaa2', seed: 423 }), 16, { roughness: .22, envMapIntensity: 1.1 }),
      glass: P.glass,
      glow: new T.MeshBasicMaterial({ color: '#f4fbff' }),
      plant: std('planter foliage', { color: '#426f50', roughness: .62 })
    };
  } else if (theme === 'riverboat'){
    const rand = seeded(501);
    const drawDock = (mode) => (c,w,h) => {
      c.fillStyle = mode === 'color' ? '#6e5b45' : mode === 'bump' ? '#808080' : '#d0d0d0';
      c.fillRect(0,0,w,h);
      const rows = 8, ph = h / rows;
      for(let p=0;p<rows;p++){
        const y=p*ph;
        if(mode==='color'){
          c.fillStyle=['#79644b','#6c5b48','#826d53','#71604d','#88745b','#665847','#75634e','#7d6b55'][p];
          c.fillRect(0,y,w,ph);
        }
        for(let i=0;i<42;i++){
          const yy=y+2+rand()*(ph-4);
          c.strokeStyle=mode==='color'?(i%3?'rgba(43,32,22,.24)':'rgba(190,169,132,.22)'):mode==='bump'?(i%2?'#666':'#999'):(i%2?'#eee':'#aaa');
          c.lineWidth=.6+rand()*1.6;
          c.beginPath();c.moveTo(0,yy);
          c.bezierCurveTo(w*.3,yy+(rand()-.5)*5,w*.7,yy+(rand()-.5)*5,w,yy+(rand()-.5)*2);c.stroke();
        }
        const joint=((p*173+80)%w);
        c.fillStyle=mode==='color'?'#2e2922':mode==='bump'?'#181818':'#ffffff';
        c.fillRect(0,y,w,3);c.fillRect(joint,y,3,ph);
        if(mode==='color'){
          c.fillStyle='rgba(190,173,143,.28)';c.fillRect(0,y+3,w,1);
          for(const x of [12,w-12,joint-9,joint+12]){
            c.fillStyle='#393832';c.beginPath();c.arc((x+w)%w,y+ph*.28,1.8,0,Math.PI*2);c.fill();
            c.beginPath();c.arc((x+w)%w,y+ph*.72,1.8,0,Math.PI*2);c.fill();
          }
        }
      }
    };
    const dock={map:castTexture(T,512,512,drawDock('color')),bumpMap:castTexture(T,512,512,drawDock('bump'),false),roughnessMap:castTexture(T,512,512,drawDock('rough'),false)};
    M={
      dock:surface('weathered dock planks',dock,40,{roughness:.88,bumpScale:.09,envMapIntensity:.65}),
      wood:wood('varnished riverboat timber','#795337','#8c6240','#4e3321','#a77b51',503,28,{roughness:.48}),
      white:paint('ivory painted steel','#e5dfcf','#cfc8b6',505,24,{roughness:.43,metalness:.18,envMapIntensity:1}),
      red:paint('oxblood painted steel','#8f382e','#783027',507,20,{roughness:.4,metalness:.3,envMapIntensity:1.05}),
      black:metal('charcoal hull steel','#293033','#41494b','#1b2123',509,{metalness:.3,roughness:.68,envMapIntensity:.55}),
      gold:metal('aged brass trim','#b69a60','#d8bf88','#806b40',511,{metalness:.82,roughness:.3}),
      steel:metal('galvanized dock railings','#8e999a','#bcc4c2','#657071',513),
      glass:std('reflective cabin glass',{color:'#29474e',roughness:.12,metalness:.48,envMapIntensity:1.6}),
      glow:new T.MeshBasicMaterial({color:'#ffe4ad'}),
      water:surface('river water', {map:null,bumpMap:castTexture(T,256,256,(c,w,h)=>{
        c.fillStyle='#808080';c.fillRect(0,0,w,h);
        for(let i=0;i<700;i++){c.strokeStyle=i%2?'rgba(255,255,255,.13)':'rgba(0,0,0,.12)';c.lineWidth=1+rand()*2;const x=rand()*w,y=rand()*h;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+8,y-2,x+12+rand()*25,y);c.stroke();}
      },false)},24,{color:'#315e60',roughness:.2,metalness:.32,envMapIntensity:1.35,bumpScale:.12})
    };
  }
  cache.set(theme,M);
  return M;
}

function finishCastScene(T, root){
  if (!root) return root;
  root.userData.castPBR = true;
  root.traverse(o => {
    if (!o.isMesh) return;
    o.userData.noBatch = o.userData.noBatch || false;
    const previous = o.onBeforeRender;
    o.onBeforeRender = function(renderer, scene, ...rest){
      if (previous) previous.call(this, renderer, scene, ...rest);
      if (!renderer || !scene || !scene.isScene) return;
      const env = ensureEnvironment(T, renderer, scene);
      if (env){
        for (const m of (Array.isArray(this.material) ? this.material : [this.material])){
          if (m && m.isMeshStandardMaterial && !m.envMap){
            m.envMap = env;
            m.needsUpdate = true;
          }
        }
      }
    };
  });
  return root;
}

const api = { getCastMaterials, finishCastScene, bakeCastUV, getMaterials, ensureEnvironment, createStudioEnvironment, framedSignTexture, woodTextures, brushedMetalTextures, tileFloorTextures };
if (typeof module !== 'undefined') module.exports = api;
if (typeof window !== 'undefined') window.level29InteriorPBR = api;
})();
