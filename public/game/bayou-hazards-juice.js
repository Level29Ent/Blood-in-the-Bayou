'use strict';
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined' || typeof THREE === 'undefined') return;

  // ================= 1. DOM JUICE OVERLAYS (HIT-FLASH + NEAR-MISS PILL) =================
  const style = document.createElement('style');
  style.textContent =
    '#level29JuiceFlash{position:fixed;inset:0;pointer-events:none;z-index:58;opacity:0;transition:opacity 180ms ease-out}' +
    '#level29NearMissPill{position:fixed;top:calc(env(safe-area-inset-top,0px) + 56px);left:50%;transform:translateX(-50%) scale(.9);pointer-events:none;z-index:59;opacity:0;padding:5px 12px;border-radius:999px;background:rgba(16,22,26,.88);border:1px solid #f0c45a;color:#f5d57a;font:800 12px/1.2 "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;box-shadow:0 4px 16px rgba(0,0,0,.5);transition:opacity 160ms ease,transform 160ms ease}' +
    '#level29NearMissPill.show{opacity:1;transform:translateX(-50%) scale(1)}';
  document.head.appendChild(style);

  const flashEl = document.createElement('div');
  flashEl.id = 'level29JuiceFlash';
  document.body.appendChild(flashEl);

  const nearMissEl = document.createElement('div');
  nearMissEl.id = 'level29NearMissPill';
  document.body.appendChild(nearMissEl);

  let flashTimer = 0;
  let nearMissTimer = 0;
  let fovKick = 0;
  let baseFov = null;

  function triggerFlash(colorRgba, durationMs) {
    flashEl.style.background = 'radial-gradient(circle at 50% 50%, transparent 45%, ' + colorRgba + ' 100%)';
    flashEl.style.opacity = '1';
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { flashEl.style.opacity = '0'; }, durationMs || 140);
  }

  function showNearMiss(label) {
    nearMissEl.textContent = label || '+ NEAR MISS';
    nearMissEl.classList.add('show');
    clearTimeout(nearMissTimer);
    nearMissTimer = setTimeout(() => nearMissEl.classList.remove('show'), 720);
  }

  function haptic(ms) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (_) {}
    }
  }

  function punchFov(amount) {
    fovKick = Math.min(4.2, fovKick + amount);
  }

  // ================= 2. POOLED 3D PARTICLE BURSTS (1 DRAW CALL FOR 96 PARTICLES) =================
  const POOL_SIZE = 96;
  let particleMesh = null;
  const particles = [];
  for (let i = 0; i < POOL_SIZE; i++) {
    particles.push({ active: false, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, scale: 0.25, color: new THREE.Color(0xffcc55) });
  }
  const _pDummy = new THREE.Object3D();
  const _pColor = new THREE.Color();

  function ensureParticlePool() {
    if (particleMesh || typeof scene === 'undefined' || !scene) return;
    const geo = new THREE.OctahedronGeometry(0.28, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    particleMesh = new THREE.InstancedMesh(geo, mat, POOL_SIZE);
    particleMesh.name = 'level29JuiceParticlePool';
    particleMesh.userData.juicePool = true;
    particleMesh.userData.noCull = true;
    particleMesh.frustumCulled = false;
    for (let i = 0; i < POOL_SIZE; i++) {
      _pDummy.position.set(0, -999, 0);
      _pDummy.scale.set(0.001, 0.001, 0.001);
      _pDummy.updateMatrix();
      particleMesh.setMatrixAt(i, _pDummy.matrix);
      particleMesh.setColorAt(i, _pColor.setHex(0xffcc55));
    }
    particleMesh.instanceMatrix.needsUpdate = true;
    if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
    scene.add(particleMesh);
  }

  function spawnBurst(wx, wy, wz, count, hexColor, speed) {
    ensureParticlePool();
    if (!particleMesh) return;
    let spawned = 0;
    const spd = speed || 6;
    for (let i = 0; i < POOL_SIZE && spawned < count; i++) {
      const pt = particles[i];
      if (!pt.active) {
        pt.active = true;
        pt.x = wx + (Math.random() - 0.5) * 0.6;
        pt.y = wy + 0.4 + Math.random() * 0.6;
        pt.z = wz + (Math.random() - 0.5) * 0.6;
        const ang = Math.random() * Math.PI * 2;
        const mag = (0.35 + Math.random() * 0.85) * spd;
        pt.vx = Math.cos(ang) * mag;
        pt.vy = 2.2 + Math.random() * (spd * 0.7);
        pt.vz = Math.sin(ang) * mag;
        pt.life = 0.28 + Math.random() * 0.26;
        pt.maxLife = pt.life;
        pt.scale = 0.55 + Math.random() * 0.75;
        pt.color.setHex(hexColor);
        spawned++;
      }
    }
  }

  // ================= 3. VISUALLY REALISTIC ENVIRONMENTAL HAZARDS (LOW DRAW-CALL BUDGET) =================
  // No abstract boxes or floating UI labels: players read real environmental cues immediately.
  let hazardGroup = null;
  const hazards = [];
  let bubbleMesh = null;
  let rippleMesh = null;
  let sparkCoreMesh = null;
  let flareGlowMesh = null;
  let hazardTick = 0;
  let lastHazardHit = 0;
  let lastNearMissAt = 0;

  function groundAt(x, z) {
    try {
      if (typeof worldH === 'function') return worldH(x, z);
    } catch (_) {}
    return 0;
  }

  function buildEnvironmentalHazards() {
    if (typeof scene === 'undefined' || !scene) return;
    if (hazardGroup && hazardGroup.parent) {
      hazardGroup.parent.remove(hazardGroup);
    }
    hazards.length = 0;
    hazardGroup = new THREE.Group();
    hazardGroup.name = 'level29EnvironmentalHazards';
    hazardGroup.userData.hazard = true;
    hazardGroup.userData.noCull = true;

    const px = (typeof player !== 'undefined' && player) ? player.x : 0;
    const pz = (typeof player !== 'undefined' && player) ? player.y : 0;

    // Curated positions around the opening streets, avenues, and bayou perimeter
    const powerLineSpots = [
      [px + 26, pz - 18], [px - 38, pz + 32], [px + 68, pz + 44], [px - 74, pz - 52]
    ];
    const oilSlickSpots = [
      [px + 18, pz + 24], [px - 28, pz - 26], [px + 56, pz - 40], [px - 60, pz + 58]
    ];
    const swampVentSpots = [
      [px + 42, pz + 16], [px - 46, pz - 12], [px + 84, pz - 22], [px - 88, pz + 28]
    ];
    const flareSpots = [
      [px + 14, pz - 30], [px - 22, pz + 42], [px + 52, pz + 64], [px - 54, pz - 66]
    ];
    const gatorRippleSpots = [
      [px + 96, pz + 14], [px - 98, pz - 34], [px + 34, pz + 96], [px - 40, pz - 96]
    ];

    const dummy = new THREE.Object3D();

    // A. Sparking Downed Power Lines (2 InstancedMeshes: fallen poles + pulsing cyan arc cores)
    const poleGeo = new THREE.CylinderGeometry(0.14, 0.18, 5.2, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b2c1e, roughness: 0.92 });
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, powerLineSpots.length);
    poles.userData.hazard = true;

    const arcGeo = new THREE.OctahedronGeometry(0.55, 0);
    const arcMat = new THREE.MeshBasicMaterial({ color: 0x5eeeff, transparent: true, opacity: 0.9 });
    sparkCoreMesh = new THREE.InstancedMesh(arcGeo, arcMat, powerLineSpots.length);
    sparkCoreMesh.userData.hazard = true;

    powerLineSpots.forEach(([x, z], idx) => {
      const y = groundAt(x, z);
      dummy.position.set(x, y + 0.35, z);
      dummy.rotation.set(0.12, idx * 1.1, Math.PI * 0.44);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poles.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x + 1.8, y + 0.5, z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      sparkCoreMesh.setMatrixAt(idx, dummy.matrix);

      hazards.push({ kind: 'powerline', x: x + 1.8, y: y + 0.5, z, r: 3.4, idx });
    });
    hazardGroup.add(poles, sparkCoreMesh);

    // B. Iridescent Oil Slicks (1 InstancedMesh)
    const oilGeo = new THREE.CircleGeometry(3.2, 14);
    oilGeo.rotateX(-Math.PI / 2);
    const oilMat = new THREE.MeshStandardMaterial({
      color: 0x161c24, emissive: 0x1b2b3d, emissiveIntensity: 0.35,
      roughness: 0.12, metalness: 0.85, transparent: true, opacity: 0.84
    });
    const oils = new THREE.InstancedMesh(oilGeo, oilMat, oilSlickSpots.length);
    oils.userData.hazard = true;
    oilSlickSpots.forEach(([x, z], idx) => {
      const y = groundAt(x, z) + 0.06;
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, idx * 0.8, 0);
      dummy.scale.set(1.15, 1, 0.82);
      dummy.updateMatrix();
      oils.setMatrixAt(idx, dummy.matrix);
      hazards.push({ kind: 'oilslick', x, y, z, r: 3.3, idx });
    });
    hazardGroup.add(oils);

    // C. Bubbling Bayou Toxic/Swamp Gas Vents (2 InstancedMeshes: glowing patches + rising bubbles)
    const ventGeo = new THREE.CircleGeometry(1.5, 12);
    ventGeo.rotateX(-Math.PI / 2);
    const ventMat = new THREE.MeshBasicMaterial({ color: 0x263829, transparent: true, opacity: 0.16, depthWrite: false });
    const vents = new THREE.InstancedMesh(ventGeo, ventMat, swampVentSpots.length);
    vents.userData.hazard = true;

    const bubGeo = new THREE.SphereGeometry(0.14, 6, 6);
    const bubMat = new THREE.MeshBasicMaterial({ color: 0x5b7058, transparent: true, opacity: 0.28, depthWrite: false });
    bubbleMesh = new THREE.InstancedMesh(bubGeo, bubMat, swampVentSpots.length * 3);
    bubbleMesh.userData.hazard = true;

    swampVentSpots.forEach(([x, z], idx) => {
      const y = groundAt(x, z) + 0.07;
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      vents.setMatrixAt(idx, dummy.matrix);
      hazards.push({ kind: 'swampgas', x, y, z, r: 3.0, idx });
    });
    hazardGroup.add(vents, bubbleMesh);

    // D. Warning Road Flares & Debris (2 InstancedMeshes: concrete debris + flickering flare cores)
    const debGeo = new THREE.DodecahedronGeometry(0.75, 0);
    const debMat = new THREE.MeshStandardMaterial({ color: 0x5c5953, roughness: 0.95 });
    const debris = new THREE.InstancedMesh(debGeo, debMat, flareSpots.length);
    debris.userData.hazard = true;

    const flGeo = new THREE.ConeGeometry(0.32, 0.9, 6);
    const flMat = new THREE.MeshBasicMaterial({ color: 0xff4b2b });
    flareGlowMesh = new THREE.InstancedMesh(flGeo, flMat, flareSpots.length);
    flareGlowMesh.userData.hazard = true;

    flareSpots.forEach(([x, z], idx) => {
      const y = groundAt(x, z);
      dummy.position.set(x, y + 0.35, z);
      dummy.rotation.set(0.3, idx * 1.4, 0.2);
      dummy.scale.set(1.2, 0.65, 1.0);
      dummy.updateMatrix();
      debris.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x + 1.1, y + 0.45, z + 0.5);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      flareGlowMesh.setMatrixAt(idx, dummy.matrix);
      hazards.push({ kind: 'flare', x: x + 1.1, y: y + 0.45, z: z + 0.5, r: 2.2, idx });
    });
    hazardGroup.add(debris, flareGlowMesh);

    // E. Gator Shoreline Ripples (1 InstancedMesh)
    const ripGeo = new THREE.RingGeometry(1.0, 1.38, 16);
    ripGeo.rotateX(-Math.PI / 2);
    const ripMat = new THREE.MeshBasicMaterial({ color: 0xc8e4d8, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    rippleMesh = new THREE.InstancedMesh(ripGeo, ripMat, gatorRippleSpots.length);
    rippleMesh.userData.hazard = true;
    gatorRippleSpots.forEach(([x, z], idx) => {
      const y = groundAt(x, z) + 0.12;
      hazards.push({ kind: 'gator_ripple', x, y, z, r: 3.4, idx });
    });
    hazardGroup.add(rippleMesh);

    scene.add(hazardGroup);
  }

  function stepHazardsAndJuice(dt) {
    hazardTick += dt;
    const now = performance.now();

    // Update pooled particles
    if (particleMesh) {
      let dirty = false;
      for (let i = 0; i < POOL_SIZE; i++) {
        const pt = particles[i];
        if (!pt.active) continue;
        dirty = true;
        pt.life -= dt;
        if (pt.life <= 0) {
          pt.active = false;
          _pDummy.position.set(0, -999, 0);
          _pDummy.scale.set(0.001, 0.001, 0.001);
          _pDummy.updateMatrix();
          particleMesh.setMatrixAt(i, _pDummy.matrix);
          continue;
        }
        pt.vy -= 14 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        const frac = Math.max(0.05, pt.life / pt.maxLife);
        _pDummy.position.set(pt.x, pt.y, pt.z);
        _pDummy.rotation.set(hazardTick * 8 + i, hazardTick * 6, 0);
        const s = pt.scale * frac;
        _pDummy.scale.set(s, s, s);
        _pDummy.updateMatrix();
        particleMesh.setMatrixAt(i, _pDummy.matrix);
        particleMesh.setColorAt(i, pt.color);
      }
      if (dirty) {
        particleMesh.instanceMatrix.needsUpdate = true;
        if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
      }
    }

    // Spring back camera FOV punch cleanly
    if (typeof camera !== 'undefined' && camera && camera.isPerspectiveCamera) {
      if (baseFov === null) baseFov = camera.fov;
      if (fovKick > 0.02) {
        fovKick *= Math.pow(0.06, dt);
        const desired = baseFov + fovKick;
        if (Math.abs(camera.fov - desired) > 0.05) {
          camera.fov = desired;
          camera.updateProjectionMatrix();
        }
      } else if (fovKick !== 0) {
        fovKick = 0;
        if (baseFov !== null && Math.abs(camera.fov - baseFov) > 0.05) {
          camera.fov = baseFov;
          camera.updateProjectionMatrix();
        }
      }
    }

    if (!hazardGroup || typeof state === 'undefined' || state !== 'play') return;

    // Animate hazard visuals (bubbles, sparks, flares, gator ripples)
    const dummy = _pDummy;
    let bIdx = 0;
    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      if (h.kind === 'powerline' && sparkCoreMesh) {
        const pulse = 0.55 + Math.abs(Math.sin(hazardTick * 18 + h.idx * 2.1)) * 0.9;
        dummy.position.set(h.x, h.y + Math.sin(hazardTick * 24 + h.idx) * 0.1, h.z);
        dummy.rotation.set(hazardTick * 9, hazardTick * 12, 0);
        dummy.scale.set(pulse, pulse, pulse);
        dummy.updateMatrix();
        sparkCoreMesh.setMatrixAt(h.idx, dummy.matrix);
        if (Math.random() < 0.05) spawnBurst(h.x, h.y, h.z, 2, 0x62f4ff, 4.5);
      } else if (h.kind === 'swampgas' && bubbleMesh) {
        for (let k = 0; k < 3; k++) {
          const cyc = ((hazardTick * 0.9 + h.idx * 0.37 + k * 0.33) % 1);
          const bx = h.x + Math.cos(h.idx * 2 + k * 2.1) * 1.3;
          const bz = h.z + Math.sin(h.idx * 2 + k * 2.1) * 1.3;
          const sc = Math.sin(cyc * Math.PI) * 1.2 + 0.1;
          dummy.position.set(bx, h.y + cyc * 1.8, bz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          bubbleMesh.setMatrixAt(bIdx++, dummy.matrix);
        }
      } else if (h.kind === 'flare' && flareGlowMesh) {
        const fl = 0.8 + Math.sin(hazardTick * 26 + h.idx * 3.1) * 0.35;
        dummy.position.set(h.x, h.y, h.z);
        dummy.rotation.set(0, hazardTick * 4, 0);
        dummy.scale.set(fl, fl * 1.2, fl);
        dummy.updateMatrix();
        flareGlowMesh.setMatrixAt(h.idx, dummy.matrix);
      } else if (h.kind === 'gator_ripple' && rippleMesh) {
        const cyc = (hazardTick * 0.55 + h.idx * 0.27) % 1;
        const sc = 0.5 + cyc * 2.4;
        dummy.position.set(h.x, h.y, h.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(sc, 1, sc);
        dummy.updateMatrix();
        rippleMesh.setMatrixAt(h.idx, dummy.matrix);
      }
    }
    if (sparkCoreMesh) sparkCoreMesh.instanceMatrix.needsUpdate = true;
    if (bubbleMesh) bubbleMesh.instanceMatrix.needsUpdate = true;
    if (flareGlowMesh) flareGlowMesh.instanceMatrix.needsUpdate = true;
    if (rippleMesh) rippleMesh.instanceMatrix.needsUpdate = true;

    // Player interaction & Near-Miss detection
    if (typeof player === 'undefined' || !player || player.dead) return;
    const px = player.x, pz = player.y;
    const speed = player.car ? Math.abs(player.car.v || 0) : Math.hypot(player.vx || 0, player.vy || 0);

    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      const d = Math.hypot(px - h.x, pz - h.z);
      if (d < h.r && now - lastHazardHit > 1100) {
        lastHazardHit = now;
        if (h.kind === 'powerline') {
          if (player.car && typeof damageCar === 'function') damageCar(player.car, 7, 'hazard');
          else if (typeof hurtPlayer === 'function') hurtPlayer(6, h.x, h.z);
          triggerFlash('rgba(70, 235, 255, 0.42)', 170);
          spawnBurst(h.x, h.y + 0.5, h.z, 12, 0x66f6ff, 8);
          if (typeof shake === 'number') shake = Math.max(shake, 8);
          punchFov(2.4);
          haptic(35);
        } else if (h.kind === 'oilslick' && player.car && speed > 1.2) {
          player.car.a += (Math.random() < 0.5 ? -1 : 1) * 0.24;
          triggerFlash('rgba(240, 196, 90, 0.25)', 130);
          spawnBurst(px, groundAt(px, pz) + 0.2, pz, 8, 0xffc857, 5);
          if (typeof shake === 'number') shake = Math.max(shake, 4.5);
          haptic(20);
        } else if (h.kind === 'swampgas' && !player.car) {
          if (typeof hurtPlayer === 'function') hurtPlayer(4, h.x, h.z);
          triggerFlash('rgba(95, 230, 110, 0.36)', 180);
          spawnBurst(px, groundAt(px, pz) + 0.5, pz, 8, 0x8cff66, 4);
          haptic(20);
        }
      } else if (d >= h.r && d < h.r + 3.2 && speed > 2.8 && now - lastNearMissAt > 2600) {
        lastNearMissAt = now;
        triggerFlash('rgba(245, 210, 95, 0.22)', 120);
        punchFov(1.8);
        showNearMiss('+ HAZARD DODGE');
        haptic(14);
      }
    }

    // High-speed driving near-miss against nearby traffic cars
    if (player.car && speed > 3.2 && typeof cars !== 'undefined' && Array.isArray(cars) && now - lastNearMissAt > 2600) {
      for (let i = 0; i < cars.length; i++) {
        const c = cars[i];
        if (!c || c === player.car || c.dead) continue;
        const d = Math.hypot(px - c.x, pz - c.y);
        if (d > 3.8 && d < 6.8) {
          lastNearMissAt = now;
          triggerFlash('rgba(245, 210, 95, 0.24)', 120);
          punchFov(2.0);
          showNearMiss('+ NEAR MISS');
          haptic(14);
          break;
        }
      }
    }
  }

  // ================= 4. WRAP COMBAT & COLLISION HOOKS FOR SNAPPY JUICE =================
  if (typeof hurtPlayer === 'function') {
    const _hurt = hurtPlayer;
    hurtPlayer = function (n, sx, sy) {
      const r = _hurt.apply(this, arguments);
      triggerFlash('rgba(220, 38, 38, 0.42)', 160);
      punchFov(2.0);
      haptic(28);
      if (typeof player !== 'undefined' && player) {
        spawnBurst(player.x, groundAt(player.x, player.y) + 1.1, player.y, 7, 0xff4444, 5.5);
      }
      return r;
    };
  }
  if (typeof damageCar === 'function') {
    const _dmgCar = damageCar;
    damageCar = function (c, n) {
      const r = _dmgCar.apply(this, arguments);
      if (c && typeof player !== 'undefined' && player && c === player.car && n >= 4) {
        triggerFlash('rgba(245, 166, 35, 0.34)', 140);
        punchFov(2.6);
        haptic(30);
        spawnBurst(c.x, groundAt(c.x, c.y) + 0.9, c.y, 12, 0xffb830, 8.5);
      }
      return r;
    };
  }
  if (typeof killZombie === 'function') {
    const _killZ = killZombie;
    killZombie = function (z) {
      const r = _killZ.apply(this, arguments);
      if (z) {
        spawnBurst(z.x, groundAt(z.x, z.y) + 1.0, z.y, 10, 0xd93829, 6.5);
        punchFov(1.3);
        haptic(16);
      }
      return r;
    };
  }
  if (typeof buildCity === 'function') {
    const _buildH = buildCity;
    buildCity = function () {
      const res = _buildH.apply(this, arguments);
      setTimeout(buildEnvironmentalHazards, 200);
      return res;
    };
  }

  let lastFrameT = performance.now();
  if (typeof render === 'function') {
    const _renH = render;
    render = function () {
      const t = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (t - lastFrameT) / 1000));
      lastFrameT = t;
      stepHazardsAndJuice(dt);
      return _renH.apply(this, arguments);
    };
  }

  setTimeout(() => {
    if (!hazardGroup) buildEnvironmentalHazards();
  }, 1500);

  window.level29HazardsJuice = {
    get hazardCount() { return hazards.length; },
    spawnBurst,
    triggerFlash,
    showNearMiss
  };
})();
