'use strict';
(function () {
  if (typeof window === 'undefined' || typeof THREE === 'undefined') return;

  // World scale: Ronniebaby / makeFigure humans are ~22–23 world units tall (~1.75m)
  const NPC_SPECS = [
    {
      id: 'tylan-johnson',
      name: 'Tylan Johnson',
      landmark: 'Opening Block Corner (Natchez Streetfront)',
      file: 'models/characters/tylan-johnson-rigged-idle-mobile.glb',
      offsetX: 28,
      offsetZ: 20,
      height: 22.8,          // ~1.78m in world units
      footOffsetFrac: 0.0,
      guardUprightRoot: false,
      idleSpeed: 0.94,
      idlePhase: 0.15,
      patrolRadius: 10,
      patrolSpeed: 0.28,
      baseYaw: -0.6
    },
    {
      id: 'sylus-zawicki',
      name: 'Sylus Zawicki',
      landmark: 'Bayou Plaza Market Promenade',
      file: 'models/characters/sylus-zawicki-rigged-idle-mobile.glb',
      offsetX: -34,
      offsetZ: 26,
      height: 22.5,          // ~1.76m in world units
      footOffsetFrac: 0.0,
      guardUprightRoot: false,
      idleSpeed: 1.04,
      idlePhase: 0.48,
      patrolRadius: 8,
      patrolSpeed: 0.22,
      baseYaw: 0.75
    },
    {
      id: 'jhanet-wilson',
      name: 'Jhanet Wilson',
      landmark: 'Riverfront Square Entrance',
      file: 'models/characters/jhanet-wilson-rigged-idle-mobile.glb',
      offsetX: 38,
      offsetZ: -30,
      height: 21.8,          // ~1.72m in world units
      footOffsetFrac: 0.0,
      guardUprightRoot: false,
      idleSpeed: 0.98,
      idlePhase: 0.77,
      patrolRadius: 6,
      patrolSpeed: 0.20,
      baseYaw: 2.35
    },
    {
      id: 'philip-federico',
      name: 'Philip Federico',
      landmark: 'Bayou Arsenal',
      file: 'models/characters/philip-federico-rigged-idle-mobile.glb',
      offsetX: 0,
      offsetZ: 48,
      height: 22.7,
      footOffsetFrac: 0.0,
      guardUprightRoot: false,
      idleSpeed: 1.0,
      idlePhase: 0.22,
      patrolRadius: 0,
      patrolSpeed: 0,
      baseYaw: 0,
      shopkeeper: true
    },
    {
      id: 'stacy-stachovic',
      name: 'Stacy Stachovic',
      landmark: 'Downtown Flower Shop',
      file: 'models/characters/stacy-stachovic-rigged-idle-mobile.glb',
      offsetX: -64,
      offsetZ: 48,
      height: 21.8,
      footOffsetFrac: 0.0,
      guardUprightRoot: false,
      idleSpeed: 0.96,
      idlePhase: 0.61,
      patrolRadius: 0,
      patrolSpeed: 0,
      baseYaw: 0,
      shopkeeper: true
    },
  ];

  const loadedNpcs = [];
  const loadErrors = [];
  let rootGroup = null;
  let initialized = false;
  let clockT = 0;

  function groundAt(x, z) {
    try {
      if (typeof worldH === 'function') return worldH(x, z);
    } catch (_) {}
    return 0;
  }

  function sanitizeClip(clip, guardUpright) {
    if (!guardUpright || !clip || !Array.isArray(clip.tracks)) return clip;
    const filtered = clip.tracks.filter((track) => {
      const n = (track.name || '').toLowerCase();
      // Remove root-node rotation/quaternion tracks that can pitch Tripo rigs horizontal
      if (n.endsWith('.quaternion') || n.endsWith('.rotation')) {
        const node = n.split('.')[0];
        if (node === 'root' || node === 'armature' || node === 'hips' || node === 'mixamorig:hips' || node === 'scene' || node === 'node_0') {
          return false;
        }
      }
      return true;
    });
    return new THREE.AnimationClip(clip.name || 'idle', clip.duration, filtered.length ? filtered : clip.tracks);
  }

  function spawnCastNpcs() {
    if (initialized || typeof scene === 'undefined' || !scene) return;
    const pbr = window.level29PbrAssets;
    const r = typeof renderer !== 'undefined' ? renderer : window.renderer;
    if (!pbr || !r) return;
    try { pbr.init(r); } catch (e) { loadErrors.push('init:' + e.message); return; }
    initialized = true;

    rootGroup = new THREE.Group();
    rootGroup.name = 'level29CastPedestrianNpcs';
    rootGroup.userData.noCull = true;
    rootGroup.userData.npc = true;
    scene.add(rootGroup);

    const anchorX = (typeof player !== 'undefined' && player && isFinite(player.x)) ? player.x : 0;
    const anchorZ = (typeof player !== 'undefined' && player && isFinite(player.y)) ? player.y : 0;
    NPC_SPECS.forEach((spec) => {
      pbr.load(spec.file).then(
        (gltf) => {
          const model = gltf.scene;
          model.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          const rawH = (isFinite(size.y) && size.y > 0.001) ? size.y : 1.75;
          const scale = spec.height / rawH;

          const holder = new THREE.Group();
          holder.name = 'CastNPC · ' + spec.name;
          holder.userData.npc = true;
          holder.userData.noCull = true;

          model.scale.multiplyScalar(scale);
          model.position.set(
            -center.x * scale,
            (-box.min.y * scale) + (spec.footOffsetFrac * spec.height),
            -center.z * scale
          );

          model.traverse((o) => {
            if (o.isMesh || o.isSkinnedMesh) {
              o.castShadow = false;
              o.receiveShadow = true;
              o.frustumCulled = true;
              o.userData.noBatch = true;
              o.userData.npc = true;
            }
          });

          holder.add(model);

          const shopPosition = spec.shopkeeper && window.level29Shopkeepers ? window.level29Shopkeepers.position(spec.id) : null;
          const wx = shopPosition ? shopPosition.x : anchorX + spec.offsetX;
          const wz = shopPosition ? shopPosition.z : anchorZ + spec.offsetZ;
          const wy = shopPosition ? window.level29Shopkeepers.ground(wx, wz) : groundAt(wx, wz);
          holder.position.set(wx, wy, wz);
          holder.rotation.y = spec.baseYaw;
          rootGroup.add(holder);

          let mixer = null;
          if (gltf.animations && gltf.animations.length > 0) {
            mixer = new THREE.AnimationMixer(model);
            const rawClip = gltf.animations.find((c) => /idle/i.test(c.name || '')) || gltf.animations[0];
            const clip = sanitizeClip(rawClip, spec.guardUprightRoot);
            const action = mixer.clipAction(clip);
            action.timeScale = spec.idleSpeed;
            action.play();
            if (clip.duration > 0) action.time = spec.idlePhase * clip.duration;
          }

          loadedNpcs.push({
            id: spec.id,
            name: spec.name,
            landmark: spec.landmark,
            holder,
            model,
            mixer,
            homeX: wx,
            homeZ: wz,
            yaw: spec.baseYaw,
            spec
          });
        }
      ).catch((err) => {
          loadErrors.push(spec.id + ':' + (err && err.message ? err.message : String(err)));
        });
    });
  }

  function stepCastNpcs(dt) {
    clockT += dt;
    if (loadedNpcs.length === 0) return;
    const hasPlayer = typeof player !== 'undefined' && player && !player.dead;
    const px = hasPlayer ? player.x : 1e9;
    const pz = hasPlayer ? player.y : 1e9;

    for (let i = 0; i < loadedNpcs.length; i++) {
      const npc = loadedNpcs[i];
      if (npc.mixer) npc.mixer.update(dt);

      // Keep Tylan's root strictly upright even if any bone offset shifts
      if (npc.spec.guardUprightRoot) {
        npc.model.rotation.x = 0;
        npc.model.rotation.z = 0;
      }

      const distToPlayer = Math.hypot(px - npc.holder.position.x, pz - npc.holder.position.z);
      // 10–14m in world scale (~130–180 world units)
      let targetYaw = npc.spec.baseYaw + Math.sin(clockT * 0.45 + i * 1.7) * 0.25;
      let targetX = npc.homeX;
      let targetZ = npc.homeZ;

      if (hasPlayer && distToPlayer < 175) {
        // Turn smoothly toward player when nearby and pause patrol to acknowledge them
        targetYaw = Math.atan2(px - npc.holder.position.x, pz - npc.holder.position.z);
      } else {
        // Gentle ambient patrol & subtle weight shift
        const ang = clockT * npc.spec.patrolSpeed + i * 2.1;
        targetX = npc.homeX + Math.cos(ang) * npc.spec.patrolRadius;
        targetZ = npc.homeZ + Math.sin(ang * 0.5) * (npc.spec.patrolRadius * 0.5);
        const dx = targetX - npc.holder.position.x;
        const dz = targetZ - npc.holder.position.z;
        if (Math.hypot(dx, dz) > 0.2) {
          targetYaw = Math.atan2(dx, dz);
        }
      }

      npc.holder.position.x += (targetX - npc.holder.position.x) * Math.min(1, dt * 1.2);
      npc.holder.position.z += (targetZ - npc.holder.position.z) * Math.min(1, dt * 1.2);
      if (npc.spec.shopkeeper && window.level29Shopkeepers) {
        npc.holder.position.y = window.level29Shopkeepers.ground(npc.holder.position.x, npc.holder.position.z);
      } else {
        const gy = groundAt(npc.holder.position.x, npc.holder.position.z);
        // Subtle breathing/weight-shift bob
        npc.holder.position.y = gy + Math.sin(clockT * 2.1 + i * 1.9) * 0.08;
      }

      // Shortest-angle smooth yaw interpolation
      let diff = targetYaw - npc.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      npc.yaw += diff * Math.min(1, dt * 4.5);
      npc.holder.rotation.y = npc.yaw;
    }
  }

  let lastT = performance.now();
  if (typeof render === 'function') {
    const _baseR = render;
    render = function () {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      if (!initialized && typeof state !== 'undefined' && state === 'play') {
        spawnCastNpcs();
      }
      stepCastNpcs(dt);
      return _baseR.apply(this, arguments);
    };
  }

  if (typeof buildCity === 'function') {
    const _baseB = buildCity;
    buildCity = function () {
      const res = _baseB.apply(this, arguments);
      if (!rootGroup || rootGroup.parent !== scene) {
        initialized = false;
        loadedNpcs.length = 0;
      }
      setTimeout(spawnCastNpcs, 300);
      return res;
    };
  }

  window.level29CastNpcs = {
    get count() { return loadedNpcs.length; },
    get errors() { return loadErrors.slice(); },
    _raw: () => loadedNpcs,
    list: () => loadedNpcs.map((n) => ({
      id: n.id,
      name: n.name,
      landmark: n.landmark,
      x: Math.round(n.holder.position.x * 10) / 10,
      y: Math.round(n.holder.position.y * 10) / 10,
      z: Math.round(n.holder.position.z * 10) / 10,
      animated: !!n.mixer
    }))
  };
})();
