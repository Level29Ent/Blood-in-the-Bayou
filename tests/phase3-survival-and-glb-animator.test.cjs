'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('three');

const Core = require('../public/game/bayou-phase3-core.js');
const GlbAnimator = require('../public/game/bayou-glb-animator.js');

const ROOT = path.resolve(__dirname, '..');

test('Phase 3: crafting recipes spend materials, heal/recharge/barricade, and unlock achievements', () => {
  const s = Core.createDefaultState();
  s.lantern.battery = 30;
  s.cabin.integrity = 60;

  const r1 = Core.craftItem(s, 'battery');
  assert.equal(r1.ok, true);
  assert.equal(s.lantern.battery, 80);
  assert.ok(s.achievements.includes('first_craft'));
  assert.ok(s.achievements.includes('lantern_keeper'));

  const r2 = Core.craftItem(s, 'medkit');
  assert.equal(r2.ok, true);
  assert.equal(s.inventory.medkits, 2);

  const r3 = Core.craftItem(s, 'flare');
  assert.equal(r3.ok, true);
  assert.equal(s.inventory.flares, 2);

  // Insufficient materials returns ok: false
  s.inventory.wood = 0;
  const r4 = Core.craftItem(s, 'barricade');
  assert.equal(r4.ok, false);
});

test('Phase 3: lantern battery drains over time, slows with Cabin Stash upgrade, and shuts off at 0%', () => {
  const s = Core.createDefaultState();
  s.lantern.battery = 50;
  s.lantern.on = true;

  const before = Core.stepLantern(s, 10);
  const baseDrain = 50 - before.battery;
  assert.ok(baseDrain > 9 && baseDrain < 13);

  // Upgrade stash to level 2 and verify slower drain
  s.cabin.stash = 2;
  const mid = s.lantern.battery;
  const afterStash = Core.stepLantern(s, 10);
  const upgradedDrain = mid - afterStash.battery;
  assert.ok(upgradedDrain < baseDrain);

  // Drain to 0 turns lantern off
  s.lantern.battery = 2;
  const empty = Core.stepLantern(s, 10);
  assert.equal(empty.battery, 0);
  assert.equal(s.lantern.on, false);
  assert.equal(empty.low, true);
});

test('Phase 3: Cabin Defense upgrades persist, increase max integrity, and unlock Safe Haven achievement', () => {
  const s = Core.createDefaultState();
  s.inventory = { wood: 40, herbs: 40, cells: 40, ammoParts: 40, medkits: 1, flares: 1 };

  assert.equal(Core.getMaxCabinIntegrity(s), 100);
  assert.equal(Core.upgradeCabin(s, 'boards').ok, true);
  assert.equal(Core.getMaxCabinIntegrity(s), 125);
  assert.equal(Core.upgradeCabin(s, 'boards').ok, true);
  assert.equal(Core.upgradeCabin(s, 'traps').ok, true);
  assert.equal(Core.upgradeCabin(s, 'traps').ok, true);
  const fifth = Core.upgradeCabin(s, 'stash');
  assert.equal(fifth.ok, true);
  assert.equal(Core.getCabinTotalLevel(s), 5);
  assert.ok(s.achievements.includes('cabin_fortress'));

  // Round-trip persistence merge
  const restored = Core.mergeState(JSON.parse(JSON.stringify(s)));
  assert.equal(restored.cabin.boards, 2);
  assert.equal(restored.cabin.traps, 2);
  assert.equal(restored.cabin.stash, 1);
});

test('Phase 3: all 3 distinct endings unlock cleanly and grant Master of the Bayou achievement', () => {
  const s = Core.createDefaultState();

  // 1. Dawn Escape: all 3 allies rescued + cabin intact
  s.alliesRescued['tylan-johnson'] = true;
  s.alliesRescued['sylus-zawicki'] = true;
  s.alliesRescued['jhanet-wilson'] = true;
  s.cabin.integrity = 90;
  const e1 = Core.evaluateEnding(s);
  assert.equal(e1.ending.id, 'dawn_escape');
  assert.equal(s.endless.unlocked, true);

  // 2. Bayou Reckoning: fortified cabin + eliminations
  s.alliesRescued['jhanet-wilson'] = false;
  s.cabin.boards = 2;
  s.cabin.traps = 2;
  s.totalKills = 20;
  const e2 = Core.evaluateEnding(s);
  assert.equal(e2.ending.id, 'bayou_reckoning');

  // 3. Lost to the Mist: lantern empty
  s.lantern.battery = 0;
  const e3 = Core.evaluateEnding(s);
  assert.equal(e3.ending.id, 'lost_to_mist');

  assert.equal(s.endingsUnlocked.length, 3);
  assert.ok(s.achievements.includes('all_three_endings'));
});

test('Phase 3: Endless Bayou Survival mode escalates waves, streak multipliers, boss waves, and timers', () => {
  const s = Core.createDefaultState();
  // Locked initially without streamer preview
  assert.equal(Core.startEndlessMode(s).ok, false);

  // Unlock via streamer preview
  const started = Core.startEndlessMode(s, { streamerPreview: true });
  assert.equal(started.ok, true);
  assert.equal(s.endless.wave, 1);

  Core.stepEndlessTimer(s, 65432);
  assert.equal(Core.formatDurationMs(s.endless.elapsedMs), '01:05.43');

  // Record 25 kills to verify multiplier scaling up to x5 and wave advancement
  let lastRes = null;
  for (let i = 0; i < 25; i++) {
    lastRes = Core.recordEndlessKill(s, 1);
  }
  assert.equal(lastRes.ok, true);
  assert.equal(s.endless.multiplier, 5);
  assert.ok(s.endless.wave >= 3);
  assert.ok(s.endless.score > 2000);

  const bossSpec = Core.getEndlessWaveSpec(5);
  assert.equal(bossSpec.isBoss, true);
  assert.ok(bossSpec.creatures.includes('bayou_alpha'));
});

test('Phase 3: Speedrun timer splits & personal best tracking', () => {
  const s = Core.createDefaultState();
  s.speedrun.enabled = true;
  s.speedrun.running = true;
  s.speedrun.elapsedMs = 45120;
  Core.recordSpeedrunSplit(s, 'ch1');
  s.speedrun.elapsedMs = 192340;
  Core.recordSpeedrunSplit(s, 'ch4');
  assert.equal(s.speedrun.splits.ch1, 45120);
  assert.equal(s.speedrun.bestMs, 192340);
  assert.equal(Core.formatDurationMs(192340), '03:12.34');
});

test('Phase 3: Lore Notes, Bayou Bestiary, Chapter Intros, and Cross-Promo Hub honor cast & studio guardrails', () => {
  const s = Core.createDefaultState();
  const comp = Core.getJournalCompletion(s);
  assert.equal(comp.loreTotal, 8);
  assert.equal(comp.bestiaryTotal, 6);
  assert.equal(comp.castCount, 5);
  assert.ok(comp.percent > 0 && comp.percent <= 100);

  // Scavenge discovers materials and lore
  const scav = Core.scavenge(s, 0.2);
  assert.ok(scav.found.wood >= 1);

  // Verify Tylan, Sylus, Jhanet present and NEVER Erik Reynolds or Paul D. Edwards
  const serialized = JSON.stringify({
    chapters: Core.CHAPTER_INTROS,
    lore: Core.LORE_NOTES,
    cast: Core.CAST_DOSSIERS,
    endings: Core.ENDINGS,
    promo: Core.CROSS_PROMO_GAMES
  });
  // Gameplay text uses fictional character names; actor names live only in the credits mapping.
  for (const fictional of ['Marcel Broussard', 'Leon Guidry', 'Odette Baptiste', 'Vince Moretti', 'Clara Beaumont']) {
    assert.ok(serialized.includes(fictional), fictional);
  }
  const gameplayText = JSON.stringify({
    chapters: Core.CHAPTER_INTROS,
    lore: Core.LORE_NOTES,
    endings: Core.ENDINGS,
    cast: Core.CAST_DOSSIERS.map(({ actor, ...rest }) => rest)
  });
  for (const actor of ['Tylan Johnson', 'Sylus Zawicki', 'Jhanet Wilson', 'Philip Federico', 'Stacy Stachovic']) {
    assert.equal(gameplayText.includes(actor), false, actor);
  }
  assert.deepEqual(Core.CAST_DOSSIERS.map(c => c.actor), ['Tylan Johnson', 'Sylus Zawicki', 'Jhanet Wilson', 'Philip Federico', 'Stacy Stachovic']);
  assert.equal(/eriks+reynolds|pauls+d.?s*edwards/i.test(serialized), false);

  // Verify all 6 required Cross-Promo titles
  const promoTitles = Core.CROSS_PROMO_GAMES.map((g) => g.title);
  for (const req of [
    'Jester Rush',
    'La Familia: Idle Mafia Tycoon',
    'Godlight',
    '29th Ward: Sniper vs. Thieves',
    'Last Light: Bayou Survivor',
    'More Level 29 Games'
  ]) {
    assert.ok(promoTitles.includes(req), 'Missing cross-promo item: ' + req);
  }
});

test('Phase 3: Play Games config, zero-pay-to-win Play Billing SKUs, official logo, and 0 AD_ID manifest', () => {
  const gamesCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'play-games-config.json'), 'utf8'));
  const billingCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'play-billing-skus.json'), 'utf8'));

  assert.equal(gamesCfg.packageName, 'com.level29.bloodinthebayou');
  assert.ok(gamesCfg.leaderboards.endless_best_wave);
  assert.ok(gamesCfg.leaderboards.fastest_story_speedrun);
  assert.ok(Object.keys(gamesCfg.achievements).length >= 10);

  assert.equal(billingCfg.packageName, 'com.level29.bloodinthebayou');
  assert.ok(billingCfg.skus.length >= 4);
  for (const sku of billingCfg.skus) {
    assert.equal(sku.cosmeticOnly, true);
    assert.equal(sku.payToWin, false);
  }

  // Official Level 29 ENT logo present in public/game/images/level29-logo.png
  const logoStat = fs.statSync(path.join(ROOT, 'public/game/images/level29-logo.png'));
  assert.ok(logoStat.size > 50000);

  // Android manifest removes AD_ID and registers Play Games + Billing plugins
  const manifest = fs.readFileSync(path.join(ROOT, 'native/ios-app/android/app/src/main/AndroidManifest.xml'), 'utf8');
  assert.ok(manifest.includes('com.google.android.gms.permission.AD_ID" tools:node="remove"'));
  const mainAct = fs.readFileSync(path.join(ROOT, 'native/ios-app/android/app/src/main/java/com/level29/bloodinthebayou/MainActivity.java'), 'utf8');
  assert.ok(mainAct.includes('registerPlugin(PlayGamesPlugin.class)'));
  assert.ok(mainAct.includes('registerPlugin(PlayBillingPlugin.class)'));
});

test('GLB Alive Animator: EVERY GLB character (Ronniebaby, Anthony/Ant, Draco, Tylan, Sylus, Jhanet) has active non-frozen animation', () => {
  const roster = GlbAnimator.GLB_CHARACTER_ROSTER;
  const ids = roster.map((r) => r.id);
  for (const expected of ['ronniebaby', 'anthony', 'draco', 'tylan-johnson', 'sylus-zawicki', 'jhanet-wilson']) {
    assert.ok(ids.includes(expected), 'Missing GLB character from animator roster: ' + expected);
  }

  // Verify every GLB file in roster exists on disk
  for (const entry of roster) {
    const abs = path.join(ROOT, 'public/game', entry.file);
    assert.ok(fs.existsSync(abs), 'Missing GLB file: ' + entry.file);
  }

  // Verify unrigged static GLB characters (Anthony/Ant, Draco, Ronniebaby) receive both
  // organic height-banded vertex shader AND visible Object3D breathing/sway/head-turn motion
  for (const staticEntry of roster.filter((r) => !r.rigged)) {
    const actor = new THREE.Group();
    const model = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshStandardMaterial());
    model.add(mesh);
    actor.add(model);
    actor.userData.referenceModel = model;

    const ctrl = GlbAnimator.createAliveController(THREE, {
      id: staticEntry.id,
      name: staticEntry.name,
      file: staticEntry.file,
      actor,
      model,
      rigged: false,
      spec: staticEntry
    });

    assert.equal(ctrl.shaderMeshCount, 1, staticEntry.name + ' should receive organic alive vertex shader');

    const rotY0 = model.rotation.y;
    const scaleY0 = model.scale.y;
    for (let i = 0; i < 30; i++) {
      ctrl.update(0.033, { player: { x: 20, y: 10 }, talking: true });
    }
    assert.equal(ctrl.frames, 30);
    assert.ok(Math.abs(model.rotation.y - rotY0) > 0.005 || Math.abs(model.scale.y - scaleY0) > 0.002,
      staticEntry.name + ' must visibly animate (not frozen)');
  }

  // Verify rigged GLB characters (Tylan, Sylus, Jhanet) update AnimationMixer and layer bone micro-motion
  for (const riggedEntry of roster.filter((r) => r.rigged)) {
    const holder = new THREE.Group();
    const model = new THREE.Group();
    const headBone = new THREE.Bone();
    headBone.name = 'Head';
    model.add(headBone);
    holder.add(model);

    let mixerUpdates = 0;
    const fakeMixer = { update(dt) { mixerUpdates += dt; } };

    const ctrl = GlbAnimator.createAliveController(THREE, {
      id: riggedEntry.id,
      name: riggedEntry.name,
      file: riggedEntry.file,
      actor: holder,
      model,
      mixer: fakeMixer,
      driveMixer: true,
      rigged: true,
      spec: riggedEntry
    });

    for (let i = 0; i < 20; i++) {
      ctrl.update(0.033, { player: { x: 15, y: 15 } });
    }
    assert.ok(mixerUpdates > 0.5, riggedEntry.name + ' must step AnimationMixer every frame');
    assert.ok(Math.abs(headBone.rotation.y) > 0.001, riggedEntry.name + ' head bone should receive subtle alive motion');
  }
});
