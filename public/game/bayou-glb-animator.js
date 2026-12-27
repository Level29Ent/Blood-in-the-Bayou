'use strict';
/**
 * Level 29 Entertainment — Universal GLB Character Alive-Motion Animator
 * Ensures EVERY GLB character in Blood in the Bayou (Ronniebaby, Anthony/Ant,
 * Draco, Tylan Johnson, Sylus Zawicki, Jhanet Wilson, and any other loaded GLB
 * character) has active, organic, grounded animation — ZERO frozen mannequins.
 */
(function () {
  const GLB_CHARACTER_ROSTER = [
    {
      id: 'ronniebaby',
      name: 'Ronniebaby',
      file: 'characters/Ronniebaby.glb',
      playerFile: 'models/Ronniebaby_character.glb',
      rigged: false,
      role: 'Campaign Lead & Mission Giver',
      phase: 0.12,
      breathAmp: 0.022,
      swayAmp: 0.032,
      headAmp: 0.11,
      gestureAmp: 0.055
    },
    {
      id: 'anthony',
      name: 'Anthony (Ant)',
      file: 'characters/Anthony.glb',
      rigged: false,
      role: 'Neighborhood Ally & Story Lead',
      phase: 0.74,
      breathAmp: 0.026,
      swayAmp: 0.038,
      headAmp: 0.14,
      gestureAmp: 0.07
    },
    {
      id: 'draco',
      name: 'Draco',
      file: 'characters/Drako.glb',
      rigged: false,
      role: 'Karma Shop Owner',
      phase: 1.53,
      breathAmp: 0.024,
      swayAmp: 0.034,
      headAmp: 0.12,
      gestureAmp: 0.065
    },
    {
      id: 'tylan-johnson',
      name: 'Marcel Broussard',
      file: 'models/characters/tylan-johnson-rigged-idle-mobile.glb',
      rigged: true,
      role: 'Opening Block Scout · Natchez Streetfront',
      phase: 0.35,
      breathAmp: 0.014,
      swayAmp: 0.018,
      headAmp: 0.09,
      gestureAmp: 0.03
    },
    {
      id: 'sylus-zawicki',
      name: 'Leon Guidry',
      file: 'models/characters/sylus-zawicki-rigged-idle-mobile.glb',
      rigged: true,
      role: 'Bayou Plaza Quartermaster · Market Promenade',
      phase: 1.18,
      breathAmp: 0.014,
      swayAmp: 0.018,
      headAmp: 0.09,
      gestureAmp: 0.03
    },
    {
      id: 'jhanet-wilson',
      name: 'Odette Baptiste',
      file: 'models/characters/jhanet-wilson-rigged-idle-mobile.glb',
      rigged: true,
      role: 'Riverfront Survivor · Quarantine Medic',
      phase: 2.04,
      breathAmp: 0.014,
      swayAmp: 0.018,
      headAmp: 0.09,
      gestureAmp: 0.03
    },
    {
      id: 'philip-federico',
      name: 'Vince Moretti',
      file: 'models/characters/philip-federico-rigged-idle-mobile.glb',
      rigged: true,
      role: 'Bayou Arsenal Gun Store Cashier',
      phase: 0.65,
      breathAmp: 0.014,
      swayAmp: 0.018,
      headAmp: 0.09,
      gestureAmp: 0.03
    },
    {
      id: 'stacy-stachovic',
      name: 'Clara Beaumont',
      file: 'models/characters/stacy-stachovic-rigged-idle-mobile.glb',
      rigged: true,
      role: 'Flower Shop Owner · Bayou Blooms',
      phase: 1.45,
      breathAmp: 0.014,
      swayAmp: 0.018,
      headAmp: 0.09,
      gestureAmp: 0.03
    }
  ];

  const ORGANIC_VERTEX_CHUNK = "#include <begin_vertex>\n{\n  float l29H = clamp((transformed.y - uL29MinY) / uL29SpanY, 0.0, 1.0);\n  float l29T = uL29Time + uL29Phase * 3.1;\n  float l29FootMask = smoothstep(0.08, 0.24, l29H);\n  float l29ChestMask = smoothstep(0.42, 0.64, l29H) * (1.0 - smoothstep(0.78, 0.92, l29H));\n  float l29Breath = sin(l29T * (1.65 + uL29Move * 1.1)) * (0.018 + uL29Talk * 0.008) * uL29SpanY;\n  vec2 l29Rel = transformed.xz - uL29CenterXZ;\n  transformed.xz += l29Rel * (l29ChestMask * (0.032 * sin(l29T * 1.65)));\n  transformed.y += l29ChestMask * l29Breath * 0.35;\n  float l29Sway = sin(l29T * 0.78) * (0.022 + uL29Move * 0.016) * uL29SpanY;\n  transformed.x += l29Sway * l29FootMask * l29H;\n  float l29ArmBand = smoothstep(0.36, 0.56, l29H) * (1.0 - smoothstep(0.76, 0.88, l29H));\n  float l29Outer = smoothstep(0.06 * uL29SpanY, 0.18 * uL29SpanY, abs(l29Rel.x));\n  float l29Gest = sin(l29T * (1.35 + uL29Talk * 1.6) + sign(l29Rel.x) * 0.9) * (0.014 + uL29Talk * 0.022) * uL29SpanY;\n  transformed.y += l29ArmBand * l29Outer * l29Gest;\n  transformed.z += l29ArmBand * l29Outer * l29Gest * 0.75;\n  float l29HeadMask = smoothstep(0.78, 0.88, l29H);\n  float l29HeadYaw = sin(l29T * 0.58) * (0.14 + uL29Talk * 0.06) + sin(l29T * 1.31) * 0.05;\n  float l29C = cos(l29HeadYaw * l29HeadMask);\n  float l29S = sin(l29HeadYaw * l29HeadMask);\n  vec2 l29HRel = transformed.xz - uL29CenterXZ;\n  transformed.x = uL29CenterXZ.x + l29HRel.x * l29C - l29HRel.y * l29S;\n  transformed.z = uL29CenterXZ.y + l29HRel.x * l29S + l29HRel.y * l29C;\n  transformed.y += l29HeadMask * sin(l29T * (0.95 + uL29Talk * 1.8)) * (0.008 + uL29Talk * 0.008) * uL29SpanY;\n  if (uL29Move > 0.05) {\n    float l29LegMask = smoothstep(0.06, 0.25, l29H) * (1.0 - smoothstep(0.45, 0.62, l29H));\n    transformed.z += sin(l29T * 7.2 + sign(l29Rel.x) * 3.14159) * 0.028 * uL29SpanY * l29LegMask * uL29Move;\n  }\n}";

  function computeAlivePose(time, opts) {
    const o = opts || {};
    const t = time + (o.phase || 0) * 3.1;
    const talking = !!o.talking;
    const moving = !!o.moving;
    const speed = Math.min(1.5, Math.max(0, o.speed || (moving ? 1 : 0)));

    const breathRate = moving ? 2.8 : (talking ? 2.1 : 1.65);
    const breathAmp = (o.breathAmp || 0.022) * (moving ? 1.25 : 1);
    const breath = Math.sin(t * breathRate) * breathAmp;

    const swayAmp = (o.swayAmp || 0.032) * (moving ? 1.4 : 1);
    const sway = Math.sin(t * 0.78) * swayAmp + Math.sin(t * 1.56) * (swayAmp * 0.25);

    const headAmp = (o.headAmp || 0.12) * (talking ? 1.25 : 1);
    const headYaw = Math.sin(t * 0.55) * headAmp + Math.sin(t * 1.23) * (headAmp * 0.35);
    const headNod = Math.sin(t * (talking ? 2.6 : 0.92)) * (talking ? 0.055 : 0.024);

    const gestureAmp = (o.gestureAmp || 0.06) * (talking ? 1.85 : 1);
    const gesture = (Math.sin(t * (talking ? 2.9 : 1.15)) * 0.5 + 0.5) * gestureAmp;

    const stride = moving ? Math.sin(t * 7.2) * 0.045 * speed : 0;
    const strideBob = moving ? Math.abs(Math.sin(t * 7.2)) * 0.16 * speed : Math.sin(t * breathRate) * 0.025;

    return { breath, sway, headYaw, headNod, gesture, stride, strideBob };
  }

  function attachOrganicVertexShader(THREE, modelRoot, uniforms) {
    if (!THREE || !modelRoot || !modelRoot.traverse) return 0;
    let patched = 0;
    modelRoot.traverse((obj) => {
      if (!obj.isMesh || obj.isSkinnedMesh || !obj.geometry || !obj.material) return;
      if (obj.userData && obj.userData.l29OrganicShader) return;

      if (!obj.geometry.boundingBox) {
        try { obj.geometry.computeBoundingBox(); } catch (_) {}
      }
      const bb = obj.geometry.boundingBox;
      const minY = bb && Number.isFinite(bb.min.y) ? bb.min.y : 0;
      const maxY = bb && Number.isFinite(bb.max.y) ? bb.max.y : 2;
      const spanY = Math.max(0.001, maxY - minY);
      const centerX = bb ? (bb.min.x + bb.max.x) * 0.5 : 0;
      const centerZ = bb ? (bb.min.z + bb.max.z) * 0.5 : 0;

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const clonedMats = mats.map((origMat) => {
        if (!origMat || typeof origMat.clone !== 'function') return origMat;
        const m = origMat.clone();
        m.onBeforeCompile = (shader) => {
          shader.uniforms.uL29Time = uniforms.uTime;
          shader.uniforms.uL29Phase = uniforms.uPhase;
          shader.uniforms.uL29Talk = uniforms.uTalk;
          shader.uniforms.uL29Move = uniforms.uMove;
          shader.uniforms.uL29MinY = { value: minY };
          shader.uniforms.uL29SpanY = { value: spanY };
          shader.uniforms.uL29CenterXZ = { value: new THREE.Vector2(centerX, centerZ) };

          shader.vertexShader =
            'uniform float uL29Time;\n' +
            'uniform float uL29Phase;\n' +
            'uniform float uL29Talk;\n' +
            'uniform float uL29Move;\n' +
            'uniform float uL29MinY;\n' +
            'uniform float uL29SpanY;\n' +
            'uniform vec2 uL29CenterXZ;\n' +
            shader.vertexShader;

          shader.vertexShader = shader.vertexShader.replace(
            '#include <begin_vertex>',
            ORGANIC_VERTEX_CHUNK
          );
        };
        m.customProgramCacheKey = () => 'l29_glb_alive_v1_' + Math.round(minY * 100) + '_' + Math.round(spanY * 100);
        m.needsUpdate = true;
        return m;
      });
      obj.material = Array.isArray(obj.material) ? clonedMats : clonedMats[0];
      obj.userData = obj.userData || {};
      obj.userData.l29OrganicShader = true;
      patched++;
    });
    return patched;
  }

  function findRigBones(modelRoot) {
    const bones = { head: null, neck: null, spine: null };
    if (!modelRoot || !modelRoot.traverse) return bones;
    modelRoot.traverse((o) => {
      if (!o.isBone && o.type !== 'Bone') return;
      const n = (o.name || '').toLowerCase();
      if (!bones.head && /(^|[:_])head$/.test(n)) bones.head = o;
      else if (!bones.neck && /neck/.test(n)) bones.neck = o;
      else if (!bones.spine && /(spine2|spine1|chest|upperchest)/.test(n)) bones.spine = o;
    });
    return bones;
  }

  function createAliveController(THREE, entry) {
    const spec = entry.spec || {};
    const actor = entry.actor || entry.holder || entry.model;
    const model = entry.model || (actor && actor.userData && actor.userData.referenceModel) || actor;
    const mixer = entry.mixer || null;
    const rigged = !!(entry.rigged || mixer);

    const restScale = model && model.scale ? model.scale.clone() : { x: 1, y: 1, z: 1 };
    const restRot = model && model.rotation ? { x: model.rotation.x, y: model.rotation.y, z: model.rotation.z } : { x: 0, y: 0, z: 0 };
    const restPos = model && model.position ? { x: model.position.x, y: model.position.y, z: model.position.z } : { x: 0, y: 0, z: 0 };

    const uniforms = {
      uTime: { value: 0 },
      uPhase: { value: spec.phase || 0 },
      uTalk: { value: 0 },
      uMove: { value: 0 }
    };

    let shaderMeshCount = 0;
    if (!rigged && THREE && model) {
      shaderMeshCount = attachOrganicVertexShader(THREE, model, uniforms);
    }

    const bones = rigged ? findRigBones(model) : { head: null, neck: null, spine: null };

    let time = 0;
    let frames = 0;
    let lastX = actor && actor.position ? actor.position.x : 0;
    let lastZ = actor && actor.position ? actor.position.z : 0;
    let lastPose = computeAlivePose(0, spec);

    return {
      id: entry.id || spec.id || 'glb-char',
      name: entry.name || spec.name || 'Bayou Character',
      file: entry.file || spec.file || '',
      rigged,
      hasMixer: !!mixer,
      shaderMeshCount,
      get frames() { return frames; },
      get time() { return time; },
      get lastPose() { return lastPose; },
      update(dt, ctx) {
        const clampedDt = Math.max(0.001, Math.min(0.05, Number.isFinite(dt) ? dt : 0.016));
        time += clampedDt;
        frames++;

        const c = ctx || {};
        let speed = 0;
        if (actor && actor.position) {
          const dx = actor.position.x - lastX;
          const dz = actor.position.z - lastZ;
          speed = Math.hypot(dx, dz) / clampedDt;
          lastX = actor.position.x;
          lastZ = actor.position.z;
        }
        const moving = c.moving !== undefined ? !!c.moving : speed > 1.5;

        let playerNear = !!c.talking;
        if (!playerNear && c.player && actor && actor.position) {
          const px = c.player.x;
          const pz = c.player.y !== undefined ? c.player.y : c.player.z;
          if (Number.isFinite(px) && Number.isFinite(pz)) {
            const dist = Math.hypot(px - actor.position.x, pz - actor.position.z);
            playerNear = dist < 110;
          }
        }

        const pose = computeAlivePose(time, {
          phase: spec.phase || 0,
          breathAmp: spec.breathAmp,
          swayAmp: spec.swayAmp,
          headAmp: spec.headAmp,
          gestureAmp: spec.gestureAmp,
          talking: playerNear,
          moving,
          speed: Math.min(1.5, speed / 22)
        });
        lastPose = pose;

        uniforms.uTime.value = time;
        uniforms.uTalk.value += ((playerNear ? 1 : 0) - uniforms.uTalk.value) * Math.min(1, clampedDt * 4);
        uniforms.uMove.value += ((moving ? 1 : 0) - uniforms.uMove.value) * Math.min(1, clampedDt * 6);

        if (mixer && entry.driveMixer) {
          mixer.update(clampedDt);
        }

        if (rigged) {
          if (bones.head && bones.head.rotation) {
            bones.head.rotation.y += pose.headYaw * 0.18;
            bones.head.rotation.x += pose.headNod * 0.15;
          }
          if (bones.spine && bones.spine.rotation) {
            bones.spine.rotation.z += pose.sway * 0.12;
          }
        } else if (model && model.scale && model.rotation) {
          model.scale.set(
            restScale.x * (1 - pose.breath * 0.32),
            restScale.y * (1 + pose.breath),
            restScale.z * (1 - pose.breath * 0.32)
          );
          model.rotation.z = restRot.z + pose.sway;
          model.rotation.y = restRot.y + pose.headYaw * 0.48 + pose.stride * 0.35;
          model.rotation.x = restRot.x + pose.headNod * 0.45 + pose.gesture * 0.25;
          if (model.position) {
            model.position.y = restPos.y + Math.max(0, pose.strideBob * 0.35);
          }

          if (playerNear && !c.combat && !c.preserveActorYaw && c.player && actor && actor.position && actor.rotation) {
            const px = c.player.x;
            const pz = c.player.y !== undefined ? c.player.y : c.player.z;
            if (Number.isFinite(px) && Number.isFinite(pz)) {
              const targetYaw = -Math.atan2(pz - actor.position.z, px - actor.position.x);
              let diff = targetYaw - actor.rotation.y;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              actor.rotation.y += diff * Math.min(1, clampedDt * 2.5);
            }
          }
        }

        return pose;
      }
    };
  }

  const coreApi = {
    GLB_CHARACTER_ROSTER,
    computeAlivePose,
    attachOrganicVertexShader,
    findRigBones,
    createAliveController
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = coreApi;
  }

  if (typeof window === 'undefined' || typeof THREE === 'undefined') return;

  const controllers = new Map();
  const seenModels = new WeakSet();
  let scanTimer = 0;
  let lastT = performance.now();

  function matchRosterSpec(nameHint) {
    const n = (nameHint || '').toLowerCase();
    if (n.includes('anthony') || n.includes('ant')) return GLB_CHARACTER_ROSTER[1];
    if (n.includes('drako') || n.includes('draco')) return GLB_CHARACTER_ROSTER[2];
    if (n.includes('ronnie')) return GLB_CHARACTER_ROSTER[0];
    if (n.includes('tylan')) return GLB_CHARACTER_ROSTER[3];
    if (n.includes('sylus')) return GLB_CHARACTER_ROSTER[4];
    if (n.includes('jhanet')) return GLB_CHARACTER_ROSTER[5];
    if (n.includes('philip-federico')) return GLB_CHARACTER_ROSTER[6];
    if (n.includes('stacy-stachovic')) return GLB_CHARACTER_ROSTER[7];
    return {
      id: 'glb-' + controllers.size,
      name: nameHint || 'Bayou NPC',
      phase: (controllers.size * 0.73) % 3.14,
      breathAmp: 0.022,
      swayAmp: 0.032,
      headAmp: 0.11,
      gestureAmp: 0.055
    };
  }

  function registerCharacter(entry) {
    if (!entry || !entry.model || seenModels.has(entry.model)) return null;
    seenModels.add(entry.model);
    const ctrl = createAliveController(THREE, entry);
    controllers.set(ctrl.id, ctrl);
    return ctrl;
  }

  function scanSceneForGlbCharacters() {
    if (typeof rbMesh !== 'undefined' && rbMesh && rbMesh.userData && rbMesh.userData.referenceModel) {
      registerCharacter({
        id: 'ronniebaby',
        name: 'Ronniebaby',
        file: 'characters/Ronniebaby.glb',
        actor: rbMesh,
        model: rbMesh.userData.referenceModel,
        rigged: false,
        spec: GLB_CHARACTER_ROSTER[0]
      });
    }

    if (window.level29CastNpcs && typeof window.level29CastNpcs._raw === 'function') {
      const list = window.level29CastNpcs._raw();
      for (const npc of list) {
        const spec = matchRosterSpec(npc.id || npc.name);
        registerCharacter({
          id: npc.id,
          name: npc.name,
          file: npc.spec && npc.spec.file ? npc.spec.file : spec.file,
          actor: npc.holder,
          model: npc.model,
          mixer: npc.mixer,
          driveMixer: false,
          rigged: true,
          spec
        });
      }
    }

    if (typeof scene !== 'undefined' && scene && typeof scene.traverse === 'function') {
      scene.traverse((obj) => {
        if (!obj || !obj.userData) return;
        const ref = obj.userData.referenceModel;
        if (ref && !seenModels.has(ref)) {
          const hint = (obj.name || '') + ' ' + (ref.name || '') + ' ' + (obj.userData.label || '');
          const spec = matchRosterSpec(hint);
          const id = spec.id === 'ronniebaby' && controllers.has('ronniebaby')
            ? 'glb-' + (obj.uuid || controllers.size)
            : spec.id;
          registerCharacter({
            id,
            name: spec.name,
            file: spec.file || '',
            actor: obj,
            model: ref,
            rigged: false,
            spec
          });
        }
      });
    }
  }

  function stepAll(dt) {
    scanTimer += dt;
    if (scanTimer >= 0.45) {
      scanTimer = 0;
      scanSceneForGlbCharacters();
    }
    const p = typeof player !== 'undefined' ? player : null;
    for (const ctrl of controllers.values()) {
      const preserveYaw = ctrl.id === 'anthony';
      ctrl.update(dt, { player: p, preserveActorYaw: preserveYaw });
    }
  }

  if (typeof render === 'function') {
    const _baseRender = render;
    render = function () {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      if (typeof state === 'undefined' || state === 'play') {
        stepAll(dt);
      }
      return _baseRender.apply(this, arguments);
    };
  }

  window.level29GlbAnimator = Object.assign({}, coreApi, {
    scan: scanSceneForGlbCharacters,
    register: registerCharacter,
    step: stepAll,
    audit() {
      scanSceneForGlbCharacters();
      return {
        rosterCount: GLB_CHARACTER_ROSTER.length,
        activeCount: controllers.size,
        roster: GLB_CHARACTER_ROSTER.map((r) => {
          const c = controllers.get(r.id);
          return {
            id: r.id,
            name: r.name,
            file: r.file,
            rigged: r.rigged,
            active: !!c,
            hasMixer: c ? c.hasMixer : false,
            shaderMeshCount: c ? c.shaderMeshCount : 0,
            frames: c ? c.frames : 0
          };
        }),
        allActive: Array.from(controllers.values()).map((c) => ({
          id: c.id,
          name: c.name,
          rigged: c.rigged,
          hasMixer: c.hasMixer,
          shaderMeshCount: c.shaderMeshCount,
          frames: c.frames
        }))
      };
    }
  });
})();
