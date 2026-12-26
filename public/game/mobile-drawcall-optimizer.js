'use strict';
(function () {
  if (typeof window === 'undefined' || typeof THREE === 'undefined') return;

  const isMobile = () =>
    (window.level29MobileBudget && window.level29MobileBudget.mobile) ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
    window.innerWidth <= 760;

  const SKIP_NAME_RE = /\b(player|ronnie|sky|skydome|water|river|ocean|gulf|terrain|mission|beacon|hazard|juice|particle|muzzle|castnpc)\b/i;

  let entries = [];
  let lights = [];
  let indexedCount = 0;
  let lastCullX = 1e9, lastCullY = 1e9, lastCullZ = 1e9;
  let lastDirX = 0, lastDirY = 0, lastDirZ = 0;
  let frameCounter = 0;
  let lastSceneChildren = -1;
  let instancedFrustumFixed = 0;
  let splitCount = 0;
  let lastCulled = 0;
  let lastActive = 0;

  const _frustum = new THREE.Frustum();
  const _projScreen = new THREE.Matrix4();
  const _mat = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _camPos = new THREE.Vector3();
  const _camDir = new THREE.Vector3();
  const _sphere = new THREE.Sphere();
  const _tmpMin = new THREE.Vector3();
  const _tmpMax = new THREE.Vector3();

  function getDynamicRoots() {
    const roots = new Set();
    try { if (typeof player !== 'undefined' && player && player.mesh) roots.add(player.mesh); } catch (_) {}
    try { if (typeof boss !== 'undefined' && boss && boss.mesh) roots.add(boss.mesh); } catch (_) {}
    try {
      if (typeof cars !== 'undefined' && Array.isArray(cars)) {
        for (let i = 0; i < cars.length; i++) if (cars[i] && cars[i].mesh) roots.add(cars[i].mesh);
      }
    } catch (_) {}
    try {
      if (typeof zombies !== 'undefined' && Array.isArray(zombies)) {
        for (let i = 0; i < zombies.length; i++) if (zombies[i] && zombies[i].mesh) roots.add(zombies[i].mesh);
      }
    } catch (_) {}
    try {
      if (typeof survivors !== 'undefined' && Array.isArray(survivors)) {
        for (let i = 0; i < survivors.length; i++) if (survivors[i] && survivors[i].mesh) roots.add(survivors[i].mesh);
      }
    } catch (_) {}
    return roots;
  }

  function shouldSkip(obj, dynRoots) {
    if (!obj || !obj.geometry) return true;
    for (let p = obj; p; p = p.parent) {
      if (dynRoots.has(p)) return true;
      const u = p.userData || {};
      if (u.noCull || u.dynamic || u.mobileMoving || u.body || u.legs || u.wheel || u.vehicles || u.hazard || u.juicePool || u.player || u.npc) {
        return true;
      }
      if (p.name && SKIP_NAME_RE.test(p.name)) return true;
    }
    return false;
  }

  function computeWorldSphere(obj) {
    obj.updateWorldMatrix(true, false);
    const g = obj.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const baseRadius = (g.boundingSphere && isFinite(g.boundingSphere.radius)) ? g.boundingSphere.radius : 3;

    if (obj.isInstancedMesh && obj.count > 0) {
      _tmpMin.set(Infinity, Infinity, Infinity);
      _tmpMax.set(-Infinity, -Infinity, -Infinity);
      let maxScale = 1;
      const step = obj.count > 128 ? Math.ceil(obj.count / 128) : 1;
      for (let i = 0; i < obj.count; i += step) {
        obj.getMatrixAt(i, _mat);
        _pos.set(_mat.elements[12], _mat.elements[13], _mat.elements[14]).applyMatrix4(obj.matrixWorld);
        if (_pos.x < _tmpMin.x) _tmpMin.x = _pos.x;
        if (_pos.y < _tmpMin.y) _tmpMin.y = _pos.y;
        if (_pos.z < _tmpMin.z) _tmpMin.z = _pos.z;
        if (_pos.x > _tmpMax.x) _tmpMax.x = _pos.x;
        if (_pos.y > _tmpMax.y) _tmpMax.y = _pos.y;
        if (_pos.z > _tmpMax.z) _tmpMax.z = _pos.z;
        const sx = Math.hypot(_mat.elements[0], _mat.elements[1], _mat.elements[2]);
        const sy = Math.hypot(_mat.elements[4], _mat.elements[5], _mat.elements[6]);
        const sz = Math.hypot(_mat.elements[8], _mat.elements[9], _mat.elements[10]);
        const ms = Math.max(sx, sy, sz);
        if (ms > maxScale && isFinite(ms)) maxScale = ms;
      }
      if (!isFinite(_tmpMin.x)) return null;
      const cx = (_tmpMin.x + _tmpMax.x) * 0.5;
      const cy = (_tmpMin.y + _tmpMax.y) * 0.5;
      const cz = (_tmpMin.z + _tmpMax.z) * 0.5;
      const halfDiag = Math.hypot(_tmpMax.x - _tmpMin.x, _tmpMax.y - _tmpMin.y, _tmpMax.z - _tmpMin.z) * 0.5;
      const radius = Math.max(2, halfDiag + baseRadius * Math.min(maxScale, 20));
      instancedFrustumFixed++;
      return { cx, cy, cz, radius };
    }

    _sphere.copy(g.boundingSphere);
    _sphere.applyMatrix4(obj.matrixWorld);
    if (!isFinite(_sphere.center.x) || !isFinite(_sphere.radius)) return null;
    return {
      cx: _sphere.center.x,
      cy: _sphere.center.y,
      cz: _sphere.center.z,
      radius: Math.max(1, _sphere.radius)
    };
  }

  function splitWideInstancedMesh(mesh, cellSize) {
    if (!mesh.parent || mesh.count < 12 || mesh.children.length > 0 || mesh.instanceColor || mesh.userData._optSplit) return null;
    const buckets = new Map();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, _mat);
      _pos.set(_mat.elements[12], _mat.elements[13], _mat.elements[14]).applyMatrix4(mesh.matrixWorld);
      const k = Math.floor(_pos.x / cellSize) + ':' + Math.floor(_pos.z / cellSize);
      let arr = buckets.get(k);
      if (!arr) { arr = []; buckets.set(k, arr); }
      arr.push(i);
    }
    if (buckets.size < 2) return null;
    const group = new THREE.Group();
    group.name = mesh.name || 'opt-spatial-group';
    group.position.copy(mesh.position);
    group.quaternion.copy(mesh.quaternion);
    group.scale.copy(mesh.scale);
    group.userData._optSplit = true;
    const created = [];
    for (const ids of buckets.values()) {
      const sub = new THREE.InstancedMesh(mesh.geometry, mesh.material, ids.length);
      sub.name = mesh.name;
      sub.castShadow = false;
      sub.receiveShadow = mesh.receiveShadow;
      sub.renderOrder = mesh.renderOrder;
      sub.frustumCulled = false;
      sub.userData._optSplit = true;
      for (let j = 0; j < ids.length; j++) {
        mesh.getMatrixAt(ids[j], _mat);
        sub.setMatrixAt(j, _mat);
      }
      sub.instanceMatrix.needsUpdate = true;
      group.add(sub);
      created.push(sub);
    }
    const parent = mesh.parent;
    parent.add(group);
    parent.remove(mesh);
    mesh.dispose();
    splitCount++;
    return created;
  }

  function rebuildIndex(sc) {
    if (!sc || !sc.traverse) return;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (e.obj && e.obj.userData && e.obj.userData._optCulled) {
        e.obj.visible = true;
        e.obj.userData._optCulled = false;
      }
    }
    entries = [];
    lights = [];
    instancedFrustumFixed = 0;

    const dynRoots = getDynamicRoots();
    const toSplit = [];

    sc.traverse((o) => {
      if (o.isPointLight || o.isSpotLight) {
        o.updateWorldMatrix(true, false);
        _pos.setFromMatrixPosition(o.matrixWorld);
        lights.push({ obj: o, x: _pos.x, y: _pos.y, z: _pos.z });
        return;
      }
      if (!o.isMesh && !o.isInstancedMesh) return;
      if (!o.visible && !o.userData._optCulled) return;
      if (shouldSkip(o, dynRoots)) return;

      const sp = computeWorldSphere(o);
      if (!sp) return;

      if (o.isInstancedMesh && sp.radius > 130 && o.count >= 12 && !o.userData._optSplit) {
        toSplit.push(o);
        return;
      }
      if (sp.radius > 320) return;

      entries.push({
        obj: o,
        sphere: new THREE.Sphere(new THREE.Vector3(sp.cx, sp.cy, sp.cz), sp.radius),
        radius: sp.radius
      });
    });

    // Spatially split wide city-spanning InstancedMeshes into 120-unit cells for aggressive culling
    for (let i = 0; i < toSplit.length; i++) {
      const subs = splitWideInstancedMesh(toSplit[i], 120);
      if (subs) {
        for (let j = 0; j < subs.length; j++) {
          const sp = computeWorldSphere(subs[j]);
          if (sp && sp.radius <= 320) {
            entries.push({
              obj: subs[j],
              sphere: new THREE.Sphere(new THREE.Vector3(sp.cx, sp.cy, sp.cz), sp.radius),
              radius: sp.radius
            });
          }
        }
      }
    }

    indexedCount = entries.length;
    lastSceneChildren = sc.children ? sc.children.length : 0;
    lastCullX = 1e9;
  }

  function applyRendererBudget(r, cam) {
    if (!r) return;
    const mob = isMobile();
    const targetPR = Math.min(window.devicePixelRatio || 1, mob ? 1.25 : 1.5);
    // Only enforce the upper limit here. Restoring full resolution in the middle
    // of a frame fights adaptive resolution and crops the post-processed world.
    if (typeof r.getPixelRatio === 'function' && r.getPixelRatio() - targetPR > 0.05) {
      r.setPixelRatio(targetPR);
    }
    if (mob && r.shadowMap && r.shadowMap.enabled) {
      r.shadowMap.enabled = false;
    }
    if (cam && cam.isPerspectiveCamera) {
      const targetFar = mob ? 340 : 480;
      if (cam.far > targetFar) {
        cam.far = targetFar;
        cam.updateProjectionMatrix();
      }
    }
  }

  function updateCulling(sc, cam, r) {
    if (!sc || !cam) return;
    frameCounter++;
    const curChildren = sc.children ? sc.children.length : 0;
    if (entries.length === 0 || curChildren !== lastSceneChildren || frameCounter === 3 || frameCounter === 8) {
      rebuildIndex(sc);
      applyRendererBudget(r, cam);
    }
    if (entries.length === 0) return;

    cam.updateMatrixWorld(false);
    _camPos.setFromMatrixPosition(cam.matrixWorld);
    cam.getWorldDirection(_camDir);

    const movedSq =
      (_camPos.x - lastCullX) * (_camPos.x - lastCullX) +
      (_camPos.y - lastCullY) * (_camPos.y - lastCullY) +
      (_camPos.z - lastCullZ) * (_camPos.z - lastCullZ);
    const dot = _camDir.x * lastDirX + _camDir.y * lastDirY + _camDir.z * lastDirZ;

    if (frameCounter > 3 && movedSq < 6 && dot > 0.994 && (frameCounter % 5 !== 0)) {
      return;
    }

    lastCullX = _camPos.x; lastCullY = _camPos.y; lastCullZ = _camPos.z;
    lastDirX = _camDir.x; lastDirY = _camDir.y; lastDirZ = _camDir.z;

    _projScreen.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_projScreen);

    const mob = isMobile();
    const dTiny = mob ? 42 : 68;
    const dSmall = mob ? 68 : 105;
    const dMed = mob ? 112 : 170;
    const dLarge = mob ? 175 : 255;
    const dHuge = mob ? 245 : 340;

    let culled = 0, active = 0;

    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const o = e.obj;
      if (!o || !o.parent) continue;

      const c = e.sphere.center;
      const dx = c.x - _camPos.x;
      const dy = c.y - _camPos.y;
      const dz = c.z - _camPos.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const rad = e.radius;

      let maxD = dHuge;
      if (rad < 2.5) maxD = dTiny;
      else if (rad < 7) maxD = dSmall;
      else if (rad < 22) maxD = dMed;
      else if (rad < 65) maxD = dLarge;

      const effDist = maxD + rad;
      let shouldShow = distSq <= effDist * effDist;
      if (shouldShow && distSq > (20 + rad) * (20 + rad)) {
        shouldShow = _frustum.intersectsSphere(e.sphere);
      }

      if (shouldShow) {
        if (o.userData._optCulled) {
          o.visible = true;
          o.userData._optCulled = false;
        }
        if (o.visible) active++;
      } else {
        if (o.visible) {
          o.visible = false;
          o.userData._optCulled = true;
        }
        culled++;
      }
    }

    if (lights.length > 0) {
      const maxLights = mob ? 3 : 6;
      const maxLightDistSq = 85 * 85;
      const scored = [];
      for (let i = 0; i < lights.length; i++) {
        const l = lights[i];
        const d2 = (l.x - _camPos.x) ** 2 + (l.y - _camPos.y) ** 2 + (l.z - _camPos.z) ** 2;
        scored.push({ l, d2 });
      }
      scored.sort((a, b) => a.d2 - b.d2);
      for (let i = 0; i < scored.length; i++) {
        const keep = i < maxLights && scored[i].d2 <= maxLightDistSq;
        const lo = scored[i].l.obj;
        if (keep) {
          if (lo.userData._optCulled) { lo.visible = true; lo.userData._optCulled = false; }
        } else if (lo.visible) {
          lo.visible = false; lo.userData._optCulled = true;
        }
      }
    }

    // Also distance-cull far dynamic entity meshes (cars, zombies, survivors) without affecting simulation
    const dynMaxDistSq = (mob ? 155 : 225) ** 2;
    const cullDynamicList = (list) => {
      if (!Array.isArray(list)) return;
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        const m = it && it.mesh;
        if (!m) continue;
        if (typeof player !== 'undefined' && player && it === player.car) {
          if (m.userData._optDynCulled) { m.visible = true; m.userData._optDynCulled = false; }
          continue;
        }
        const dx = (m.position.x || 0) - _camPos.x;
        const dz = (m.position.z || 0) - _camPos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 > dynMaxDistSq) {
          if (m.visible) { m.visible = false; m.userData._optDynCulled = true; }
          culled++;
        } else if (m.userData._optDynCulled) {
          m.visible = true; m.userData._optDynCulled = false;
        }
      }
    };
    try { if (typeof cars !== 'undefined') cullDynamicList(cars); } catch (_) {}
    try { if (typeof zombies !== 'undefined') cullDynamicList(zombies); } catch (_) {}
    try { if (typeof survivors !== 'undefined') cullDynamicList(survivors); } catch (_) {}

    lastCulled = culled;
    lastActive = active;
  }

  function patchRenderer() {
    const r = typeof renderer !== 'undefined' ? renderer : window.renderer;
    if (!r || r._level29OptPatched) return;
    r._level29OptPatched = true;
    const _origRender = r.render.bind(r);
    r.render = function (sc, cam) {
      updateCulling(sc, cam, r);
      return _origRender(sc, cam);
    };
    if (typeof camera !== 'undefined') applyRendererBudget(r, camera);
  }

  if (typeof buildCity === 'function') {
    const _baseBuild = buildCity;
    buildCity = function () {
      const res = _baseBuild.apply(this, arguments);
      patchRenderer();
      setTimeout(() => {
        patchRenderer();
        if (typeof scene !== 'undefined') rebuildIndex(scene);
        const r = typeof renderer !== 'undefined' ? renderer : window.renderer;
        if (r && typeof camera !== 'undefined') applyRendererBudget(r, camera);
      }, 150);
      return res;
    };
  }

  if (typeof render === 'function') {
    const _baseRender = render;
    render = function () {
      patchRenderer();
      return _baseRender.apply(this, arguments);
    };
  }

  patchRenderer();

  window.level29DrawCallOptimizer = {
    rebuildIndex: () => typeof scene !== 'undefined' && rebuildIndex(scene),
    get stats() {
      return {
        indexed: indexedCount,
        culled: lastCulled,
        active: lastActive,
        instancedFrustumFixed,
        splitCount,
        mobile: isMobile()
      };
    }
  };
})();
