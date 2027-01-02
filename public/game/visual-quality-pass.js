'use strict';
(function () {
  if (typeof window === 'undefined' || typeof THREE === 'undefined') return;

  let pmremEnv = null;
  let cc0Loaded = false;
  let cc0Sets = null;
  let lastCity = null;
  let nextScan = 0;
  const enhancedMats = new WeakSet();

  function getMaxAniso() {
    try { return Math.min(16, renderer?.capabilities?.getMaxAnisotropy?.() || 8); } catch (_) { return 8; }
  }

  function buildPmremEnv() {
    if (pmremEnv || typeof renderer === 'undefined' || !renderer) return pmremEnv;
    try {
      const cv = document.createElement('canvas');
      cv.width = 512; cv.height = 256;
      const ctx = cv.getContext('2d');
      // Natural Gulf Coast twilight/overcast sky gradient (no garish neon / AI look)
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0.0, '#1c2b3d');
      grad.addColorStop(0.32, '#3a546d');
      grad.addColorStop(0.47, '#a89c86');
      grad.addColorStop(0.50, '#d8c5a4');
      grad.addColorStop(0.54, '#4e5852');
      grad.addColorStop(0.75, '#252d2a');
      grad.addColorStop(1.0, '#121716');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
      // Soft sun disc + warm street-bounce highlights for realistic speculars
      const sun = ctx.createRadialGradient(140, 108, 2, 140, 108, 42);
      sun.addColorStop(0, 'rgba(255,244,220,0.95)');
      sun.addColorStop(0.35, 'rgba(245,214,168,0.45)');
      sun.addColorStop(1, 'rgba(245,214,168,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(90, 60, 100, 100);
      const tex = new THREE.CanvasTexture(cv);
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.encoding = THREE.sRGBEncoding;
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      pmremEnv = pmrem.fromEquirectangular(tex).texture;
      tex.dispose();
      pmrem.dispose();
    } catch (e) {
      console.warn('PMREM env fallback:', e);
    }
    return pmremEnv;
  }

  function loadTex(loader, url, srgb, rx, ry) {
    const t = loader.load(url);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = getMaxAniso();
    t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding;
    return t;
  }

  function ensureCC0Sets() {
    if (cc0Loaded) return cc0Sets;
    cc0Loaded = true;
    try {
      const loader = new THREE.TextureLoader();
      const base = 'textures/cc0/';
      cc0Sets = {
        asphalt: {
          map: loadTex(loader, base + 'asphalt_diff_2k.jpg', true, 6, 6),
          normalMap: loadTex(loader, base + 'asphalt_nor_2k.jpg', false, 6, 6),
          roughnessMap: loadTex(loader, base + 'asphalt_rough_2k.jpg', false, 6, 6),
        },
        concrete: {
          map: loadTex(loader, base + 'concrete_diff_2k.jpg', true, 4, 4),
          normalMap: loadTex(loader, base + 'concrete_nor_2k.jpg', false, 4, 4),
          roughnessMap: loadTex(loader, base + 'concrete_rough_2k.jpg', false, 4, 4),
        },
        brick: {
          map: loadTex(loader, base + 'brick_diff_2k.jpg', true, 3, 2),
          normalMap: loadTex(loader, base + 'brick_nor_2k.jpg', false, 3, 2),
          roughnessMap: loadTex(loader, base + 'brick_rough_2k.jpg', false, 3, 2),
        },
      };
    } catch (e) {
      console.warn('CC0 texture load fallback:', e);
    }
    return cc0Sets;
  }

  function upgradeRendererAndLighting() {
    if (typeof renderer === 'undefined' || !renderer || typeof scene === 'undefined' || !scene) return;
    const targetPR = Math.min(window.devicePixelRatio || 1, 2);
    if (renderer.getPixelRatio() < targetPR - 0.05 && (!window.__l29AdaptiveLow)) {
      renderer.setPixelRatio(targetPR);
    }
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    if (!renderer.toneMappingExposure || renderer.toneMappingExposure < 1.02) {
      renderer.toneMappingExposure = 1.08;
    }
    if (renderer.shadowMap) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    if (!scene.environment) {
      const env = buildPmremEnv();
      if (env) scene.environment = env;
    }
    // Configure primary directional light for tight 2048 soft shadows
    scene.traverse(o => {
      if (o.isDirectionalLight && o.shadow) {
        o.castShadow = true;
        if (o.shadow.mapSize.width < 2048) {
          o.shadow.mapSize.set(2048, 2048);
          if (o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; }
        }
        const cam = o.shadow.camera;
        if (cam && cam.isOrthographicCamera) {
          cam.left = -140; cam.right = 140; cam.top = 140; cam.bottom = -140;
          cam.near = 10; cam.far = 700;
          cam.updateProjectionMatrix();
        }
        o.shadow.bias = -0.0004;
        o.shadow.normalBias = 0.04;
        o.shadow.radius = 2.2;
      }
    });
  }

  function upgradeSceneMaterials() {
    if (typeof scene === 'undefined' || !scene) return;
    const maxA = getMaxAniso();
    const sets = ensureCC0Sets();
    scene.traverse(o => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m || enhancedMats.has(m)) continue;
        enhancedMats.add(m);
        // Max anisotropy + mipmaps on all existing textures
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'aoMap']) {
          const t = m[k];
          if (t && t.isTexture) {
            if (t.anisotropy < maxA) t.anisotropy = maxA;
            if (!t.generateMipmaps && !(t.image && (t.image.width & (t.image.width - 1)))) {
              t.generateMipmaps = true;
              t.minFilter = THREE.LinearMipmapLinearFilter;
            }
            t.needsUpdate = true;
          }
        }
        if (!sets || !m.isMeshStandardMaterial) continue;
        if (m.userData?.skinWrap || /skin|eye|glass|window|water|sign|neon|glow/i.test((m.name || '') + ' ' + (o.name || ''))) continue;

        const hex = m.color ? m.color.getHexString() : '';
        // Asphalt boulevards / road slabs
        if (hex === '343e43' || /asphalt|road|boulevard|parking/i.test(o.name || '')) {
          if (!m.normalMap) {
            m.map = sets.asphalt.map;
            m.normalMap = sets.asphalt.normalMap;
            m.normalScale = new THREE.Vector2(0.55, 0.55);
            m.roughnessMap = sets.asphalt.roughnessMap;
            m.roughness = 0.88;
            m.envMapIntensity = 0.55;
            m.needsUpdate = true;
          }
          o.receiveShadow = true;
        } else if (!m.map && !m.normalMap && o.parent && (o.parent === cityGroup || /building|wall|facade|concrete|sidewalk|curb/i.test(o.name || ''))) {
          // Untextured city buildings & concrete sidewalks: apply CC0 brick or brushed concrete normal+roughness
          const isSidewalk = /sidewalk|curb|concrete|lot|plaza|deck/i.test(o.name || '') || (m.color && m.color.r > 0.35 && Math.abs(m.color.r - m.color.b) < 0.08);
          const pack = isSidewalk ? sets.concrete : sets.brick;
          m.normalMap = pack.normalMap;
          m.normalScale = new THREE.Vector2(0.45, 0.45);
          m.roughnessMap = pack.roughnessMap;
          m.roughness = Math.max(m.roughness || 0.8, 0.78);
          m.envMapIntensity = 0.45;
          m.needsUpdate = true;
          o.receiveShadow = true;
        }
      }
    });
  }

  function applyAll() {
    upgradeRendererAndLighting();
    upgradeSceneMaterials();
  }

  // Hook into buildCity and update loop without interfering with tests
  if (typeof buildCity === 'function') {
    const prevBuild = buildCity;
    buildCity = function () {
      const r = prevBuild.apply(this, arguments);
      lastCity = typeof city !== 'undefined' ? city : null;
      setTimeout(applyAll, 60);
      return r;
    };
  }
  if (typeof update === 'function') {
    const prevUpdate = update;
    update = function () {
      const r = prevUpdate.apply(this, arguments);
      if (typeof frame === 'number' && (frame === 5 || frame === 45 || frame >= nextScan || (typeof city !== 'undefined' && city !== lastCity))) {
        lastCity = typeof city !== 'undefined' ? city : null;
        nextScan = frame + 180;
        applyAll();
      }
      return r;
    };
  }
  window.level29VisualQuality = { applyAll, getMaxAniso };
})();
