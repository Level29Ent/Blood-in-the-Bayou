// Level 29 graphics upgrade: color-managed tone mapping, sun shadows,
// gradient sky dome with sun glow and stars, and a cinematic vignette.
// Loaded last; wraps initGL/render the same way the other expansion files do.
(function(){
  // Default lightweight; explicit user choice can opt into higher quality.
  let quality='low';try{const q=localStorage.getItem('level29.graphics.stage1');if(['low','medium','high'].includes(q))quality=q;}catch(_){} // Safe initial frame; explicit menu choice can opt in later.

  let preferred=quality, starting=false, adaptive=null;
  const tiers=['low','medium','high'];
  function activeQuality(){const q=adaptive||preferred;return starting?'low':window.level29MobileBudget?.quality(q)||q;}
  quality=activeQuality();
  const SHADOW = {
    high:   { size: 2048, extent: 200, every: 4 },
    medium: { size: 512, extent: 170, every: 8 },
    low:    null,
  };

  const sunDir = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const seenMats = new WeakSet();
  const nightSky = new THREE.Color('#111e32'), duskSky = new THREE.Color('#526584'), daySky = new THREE.Color('#538abd');
  const overcastSky = new THREE.Color('#647783'), moon = new THREE.Color('#b5d1f1');
  let sky = null, ready = false, frameN = 0, vignette = null, scannedCity=null;

  function fixTexture(t){
    if (t && t.encoding !== THREE.sRGBEncoding){ t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return true; }
    return false;
  }
  function fixMaterial(m){
    if (!m || seenMats.has(m)) return;
    seenMats.add(m);
    let changed = fixTexture(m.map);
    if (fixTexture(m.emissiveMap)) changed = true;
    // Canvas-drawn signage reads as self-lit; tone mapping at low exposure made it murky.
    if (m.isMeshBasicMaterial && m.map && m.map.isCanvasTexture && !m.transparent && m.toneMapped){ m.toneMapped = false; changed = true; }
    if (changed) m.needsUpdate = true;
  }

  function prepareObject(o){
    if (o.userData.__gfx) return;
    o.userData.__gfx = true;
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach(fixMaterial);
    const lit = mats.some(m => m && !m.isMeshBasicMaterial && !m.isShaderMaterial);
    const solid = mats.every(m => m && !m.transparent);
    o.receiveShadow = lit;
    o.castShadow = lit && solid;
  }

  function scanScenes(){
    scene.traverse(prepareObject);
    if (vmScene) vmScene.traverse(o => { if (o.isMesh){ const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(fixMaterial); } });
  }

  function makeSky(){
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        horizon: { value: new THREE.Color() },
        zenith:  { value: new THREE.Color() },
        sunColor:{ value: new THREE.Color() },
        sunDir:  { value: new THREE.Vector3(0, 1, 0) },
        night:   { value: 0 },
        sunSize: { value: 1 },
        cloudCover: { value: 0.4 },
        cloudDetail: { value: 0 },
        wind: { value: 0 },
      },
      vertexShader: `
        varying vec3 vDir;
        void main(){
          vDir = normalize(position);
          vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_Position = p.xyww;
        }`,
      fragmentShader: `
        uniform vec3 horizon; uniform vec3 zenith; uniform vec3 sunColor; uniform vec3 sunDir;
        uniform float night; uniform float sunSize;
        uniform float cloudCover; uniform float cloudDetail; uniform float wind;
        varying vec3 vDir;
        float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float cloudNoise(vec2 p){
          vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(hash(vec3(i,4.)),hash(vec3(i+vec2(1.,0.),4.)),f.x),
            mix(hash(vec3(i+vec2(0.,1.),4.)),hash(vec3(i+1.,4.)),f.x),f.y);
        }
        void main(){
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 col = mix(horizon, zenith, pow(smoothstep(0.0, 0.72, h), 0.47));
          float s = max(dot(d, normalize(sunDir)), 0.0);
          col += sunColor * (pow(s, 9.0) * 0.14 + pow(s, 64.0) * 0.28) * sunSize;
          if (night > 0.0){
            vec3 cell = floor(d * 310.0);
            float star = step(0.998, hash(cell)) * smoothstep(0.08, 0.40, h);
            col += vec3(0.52, 0.65, 0.86) * star * night * (1. - cloudCover) * (.4 + .6 * hash(cell + 7.0));
          }
          col += sunColor * smoothstep(.99948, .99978, s) * sunSize * mix(2.2, .7, night);
          if (h > .022) {
            // A projected cloud sheet: no extra draw, textures or ray-march on Low.
            vec2 p = d.xz / (.24 + h) * 3.3 + vec2(11. + wind, 6. - wind*.31);
            float broad = cloudNoise(p);
            float shape = broad*.66 + cloudNoise(p*2.09+7.)*.34;
            if (cloudDetail > 0.) shape=mix(shape,shape*.83+cloudNoise(p*4.21-3.)*.12+cloudNoise(p*8.3+4.)*.05,cloudDetail);
            float cloud = smoothstep(.71-cloudCover*.43,.88-cloudCover*.44,shape)*smoothstep(.022,.19,h);
            vec3 shadow = mix(horizon*.93,zenith*.83,smoothstep(.08,.85,h));
            vec3 silver = mix(vec3(.61,.67,.72),sunColor*.93,pow(s,5.)*sunSize);
            silver = mix(silver,vec3(.065,.10,.15),night);
            float edge = smoothstep(.35,.72,shape+(shape-broad)*.8);
            col=mix(col,mix(shadow,silver,edge*.76),cloud*.78);
          }
          col = mix(horizon, col, smoothstep(-0.035, 0.07, d.y));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
      side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = -1000;
    mesh.userData.__gfx = true;
    mesh.onBeforeRender = (r, s, cam) => {
      updateSky();
      mesh.position.copy(cam.position); mesh.scale.setScalar(cam.far * 0.95); mesh.updateMatrixWorld();
    };
    return mesh;
  }

  function updateSky(){
    if (!sky) return;
    const u = sky.material.uniforms;
    const mode = lightMode || 'day';
    u.horizon.value.copy(scene.fog ? scene.fog.color : scene.background);
    const weather=window.level29Weather?.kind||'clear', storm=weather==='storm', wet=storm||weather==='rain', fog=weather==='fog';
    const z = mode === 'night' ? nightSky : mode === 'dusk' ? duskSky : daySky;
    u.zenith.value.copy(z).lerp(overcastSky,mode==='night'?0:storm?.65:wet?.45:fog?.32:0);
    u.sunColor.value.copy(mode==='night'?moon:sun.color);
    updateSunDirection();
    u.sunDir.value.copy(sunDir);
    u.night.value = mode === 'night' ? 1 : 0;
    u.sunSize.value = (mode === 'night' ? .36 : 1)*(storm?.09:wet?.23:fog?.43:1);
    u.cloudCover.value = storm?.91:wet?.76:fog?.64:mode==='night'?.27:.46;
    u.cloudDetail.value = quality==='high'?1:quality==='medium'?.65:0;
    u.wind.value = (window.level29TimeOfDay?.seconds||0)*.013;
  }

  function applyQuality(){
    const cfg = window.level29MobileBudget?.mobile?null:SHADOW[quality];
    renderer.shadowMap.enabled = !!cfg;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = !!cfg;
    sun.castShadow = !!cfg;
    if(!cfg)window.level29MobileBudget?.releaseShadow(sun);
    if (cfg){
      const sh = sun.shadow;
      if (sh.mapSize.x !== cfg.size){
        sh.mapSize.set(cfg.size, cfg.size);
        if (sh.map){ sh.map.dispose(); sh.map = null; }
      }
      const c = sh.camera;
      c.left = -cfg.extent; c.right = cfg.extent; c.top = cfg.extent; c.bottom = -cfg.extent;
      c.near = 10; c.far = 2000; c.updateProjectionMatrix();
      sh.bias = -0.0004; sh.normalBias = cfg.size >= 2048 ? 0.28 : 0.6; sh.radius = 2;
    }
    scene.traverse(o => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => m.needsUpdate = true); } });
    if (vignette) vignette.style.opacity = quality === 'low' ? '0.6' : '1';
  }

  function updateSunDirection(){
    const hour=window.level29TimeOfDay?.hour;
    if(!Number.isFinite(hour))return;
    // Derive from the same position/target used by the light, not a second path.
    sunDir.copy(sun.position).sub(sun.target.position).normalize();
  }
  function updateShadowCamera(){
    const cfg = window.level29MobileBudget?.mobile?null:SHADOW[quality];
    if (!cfg) return;
    renderer.shadowMap.autoUpdate = false;
    if (frameN % cfg.every === 0) renderer.shadowMap.needsUpdate = true;
    const focus = camera.position;
    const texel = (cfg.extent * 2) / cfg.size;
    tmp.set(Math.round(focus.x / texel) * texel, focus.y, Math.round(focus.z / texel) * texel);
    sun.target.position.copy(tmp);
    sun.position.copy(tmp).addScaledVector(sunDir, 900);
    sun.target.updateMatrixWorld();
  }

  function addVignette(){
    const gl = document.getElementById('gl');
    vignette = document.createElement('div');
    vignette.setAttribute('aria-hidden', 'true');
    vignette.style.cssText = 'position:absolute;inset:0;z-index:1;pointer-events:none;' +
      'background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 55%,rgba(10,6,14,.38) 100%);';
    gl.after(vignette);
  }

  function setup(){
    if (ready || !renderer) return;
    ready = true;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    sunDir.copy(sun.position).normalize();
    scene.add(sun.target);
    hemi.groundColor.set('#5a4a38');
    sky = makeSky();
    scene.add(sky);
    addVignette();
    applyQuality();
    scanScenes();
  }

  const baseInit = initGL;
  initGL = function(){ baseInit.apply(this, arguments); setup(); };

  const baseRender = render;
  render = function(){
    if (renderer && !ready) setup();
    if (ready){
      frameN++;
      if(scannedCity!==city){scanScenes();scannedCity=city;}
      updateShadowCamera();
    }
    baseRender.apply(this, arguments);
  };

  function refreshQuality(){
    const old=quality;quality=activeQuality();
    if(old!==quality&&typeof renderer!=='undefined'&&renderer&&ready)applyQuality();
  }
  window.level29Graphics={
    get quality(){return quality;},get preferred(){return preferred;},get adaptive(){return adaptive!==null;},get skyActive(){return !!sky;},
    setStarting(value){starting=!!value;refreshQuality();},
    // A performance fallback lasts only for this page session. Keep the player's
    // saved preset intact, and let selecting it again retry its full quality.
    setAdaptiveQuality(q){
      if(!tiers.includes(q)||starting||tiers.indexOf(q)>=tiers.indexOf(quality))return;
      adaptive=q;refreshQuality();
    },
    setQuality(q){
      if(!tiers.includes(q)||(q===preferred&&!adaptive))return;
      adaptive=null;preferred=q;try{localStorage.setItem('level29.graphics.stage1',preferred);}catch(_){}
      refreshQuality();
    },
  };
})();
