'use strict';
/**
 * Blood in the Bayou — Phase 3 Runtime Integration (Level 29 Entertainment)
 * Wires:
 *  1. Procedural Web Audio Directional Swamp Horror + Jump-Scare Stingers
 *  2. Dramatic Chapter Intro Cards (Tylan Johnson, Sylus Zawicki, Jhanet Wilson)
 *  3. Survival Crafting + Lantern Battery + Cabin Defense Upgrades
 *  4. Multiple Endings (Dawn Escape, Bayou Reckoning, Lost to the Mist)
 *  5. Unlockable Endless Bayou Survival Mode + Canvas PNG Scorecard Export
 *  6. Speedrun Timer + Google Play Games + Optional Cosmetic Play Billing
 *  7. Collectible Lore Notes & Bayou Bestiary Journal
 *  8. "More from Level 29 Entertainment" Cross-Promo Hub + Official Logo
 *  9. Mobile Haptics & Zero-Overflow Responsive HUD
 */
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const Core = window.level29Phase3Core;
  if (!Core) return;

  const LOGO_PATH = 'images/level29-logo.png';

  function loadState() {
    try {
      const raw = localStorage.getItem(Core.STORAGE_KEY);
      if (raw) return Core.mergeState(JSON.parse(raw));
    } catch (_) {}
    return Core.createDefaultState();
  }

  function saveState(st) {
    try {
      localStorage.setItem(Core.STORAGE_KEY, JSON.stringify(st));
    } catch (_) {}
  }

  const p3 = loadState();
  let activeTab = 'crafting';
  let toastTimer = 0;
  let chapterTimer = 0;
  let lastFrameT = performance.now();
  let lastJumpScareAt = 0;
  let lastZombieKillCount = 0;

  // ==================== HAPTICS ====================
  const HAPTIC_PATTERNS = {
    hit: [28],
    craft: [16, 28, 22],
    lantern: [14],
    jumpscare: [55, 35, 75],
    wave: [24, 30, 40],
    ending: [30, 40, 30, 40, 70]
  };

  function triggerHaptic(kind) {
    if (!p3.settings.haptics) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(HAPTIC_PATTERNS[kind] || [18]);
      } catch (_) {}
    }
  }

  // ==================== DIRECTIONAL SWAMP HORROR AUDIO ====================
  const horrorAudio = (function createHorrorAudio() {
    let ctx = null;
    let masterGain = null;
    let droneOsc = null;
    let droneGain = null;
    let waterGain = null;
    let waterPanner = null;
    let started = false;
    let ambienceTimer = 0;

    function ensureContext() {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        masterGain = ctx.createGain();
        masterGain.gain.value = p3.settings.horrorAudio ? 0.22 : 0;
        masterGain.connect(ctx.destination);
      } catch (_) {
        ctx = null;
      }
      return ctx;
    }

    function createPanner(panVal) {
      if (!ctx) return masterGain;
      if (typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        p.pan.value = Math.max(-1, Math.min(1, panVal || 0));
        p.connect(masterGain);
        return p;
      }
      return masterGain;
    }

    function startAmbience() {
      if (started || !p3.settings.horrorAudio) return;
      const c = ensureContext();
      if (!c) return;
      if (c.state === 'suspended') c.resume().catch(() => {});
      started = true;

      try {
        // 1. Dynamic Tension Sub-Drone
        droneOsc = c.createOscillator();
        droneOsc.type = 'sawtooth';
        droneOsc.frequency.value = 46;
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 110;
        droneGain = c.createGain();
        droneGain.gain.value = 0.04;
        droneOsc.connect(lp);
        lp.connect(droneGain);
        droneGain.connect(masterGain);
        droneOsc.start();

        // 2. Rushing Bayou Water Bed (looping filtered noise)
        const bufLen = c.sampleRate * 2;
        const noiseBuf = c.createBuffer(1, bufLen, c.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * 0.35;
        const src = c.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 340;
        bp.Q.value = 0.9;
        waterGain = c.createGain();
        waterGain.gain.value = 0.045;
        waterPanner = createPanner(0);
        src.connect(bp);
        bp.connect(waterGain);
        waterGain.connect(waterPanner);
        src.start();
      } catch (_) {}
    }

    function playCricket(pan) {
      if (!ctx || !started || !p3.settings.horrorAudio) return;
      const t = ctx.currentTime;
      const out = createPanner(pan);
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 3900 + Math.random() * 450;
        g.gain.setValueAtTime(0.0001, t + i * 0.09);
        g.gain.linearRampToValueAtTime(0.022, t + i * 0.09 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.075);
        osc.connect(g);
        g.connect(out);
        osc.start(t + i * 0.09);
        osc.stop(t + i * 0.09 + 0.08);
      }
    }

    function playFrog(pan) {
      if (!ctx || !started || !p3.settings.horrorAudio) return;
      const t = ctx.currentTime;
      const out = createPanner(pan);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(118, t);
      osc.frequency.exponentialRampToValueAtTime(76, t + 0.24);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.3);
    }

    function playWoodCreak(pan) {
      if (!ctx || !started || !p3.settings.horrorAudio) return;
      const t = ctx.currentTime;
      const out = createPanner(pan);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, t);
      osc.frequency.linearRampToValueAtTime(145, t + 0.36);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 420;
      bp.Q.value = 5;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.04, t + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      osc.connect(bp);
      bp.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.42);
    }

    function triggerJumpScare(reason, pan) {
      const now = performance.now();
      if (now - lastJumpScareAt < 3500) return false;
      lastJumpScareAt = now;
      triggerHaptic('jumpscare');

      const flash = document.getElementById('l29P3JumpFlash');
      if (flash) {
        flash.style.opacity = '1';
        setTimeout(() => { flash.style.opacity = '0'; }, 240);
      }

      if (p3.settings.horrorAudio) {
        const c = ensureContext();
        if (c) {
          if (c.state === 'suspended') c.resume().catch(() => {});
          try {
            const t = c.currentTime;
            const out = createPanner(pan || 0);
            // Sub-bass slam + discordant metallic stinger
            const freqs = [62, 587, 622, 880];
            for (const f of freqs) {
              const osc = c.createOscillator();
              const g = c.createGain();
              osc.type = f < 100 ? 'sine' : 'sawtooth';
              osc.frequency.setValueAtTime(f, t);
              osc.frequency.exponentialRampToValueAtTime(f * 0.65, t + 0.42);
              g.gain.setValueAtTime(f < 100 ? 0.28 : 0.08, t);
              g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
              osc.connect(g);
              g.connect(out);
              osc.start(t);
              osc.stop(t + 0.5);
            }
          } catch (_) {}
        }
      }
      if (reason) showToast('AMBUSH: ' + reason);
      return true;
    }

    function step(dt, threatLevel) {
      if (!p3.settings.horrorAudio) {
        if (masterGain && ctx) masterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
        return;
      }
      if (!started) return;
      if (masterGain && ctx) masterGain.gain.setTargetAtTime(0.22, ctx.currentTime, 0.2);
      if (droneGain && ctx) {
        const target = 0.03 + Math.min(1, Math.max(0, threatLevel || 0)) * 0.11;
        droneGain.gain.setTargetAtTime(target, ctx.currentTime, 0.25);
      }
      if (waterPanner && waterPanner.pan && ctx) {
        waterPanner.pan.value = Math.sin(performance.now() * 0.00035) * 0.55;
      }
      ambienceTimer += dt;
      if (ambienceTimer >= 2.8) {
        ambienceTimer = 0;
        const pan = Math.random() * 1.8 - 0.9;
        const r = Math.random();
        if (r < 0.45) playCricket(pan);
        else if (r < 0.78) playFrog(pan);
        else playWoodCreak(pan);
      }
    }

    return { startAmbience, triggerJumpScare, step };
  })();

  // ==================== CAPACITOR PLAY GAMES & BILLING CONNECTIONS ====================
  function getPlugin(name) {
    try {
      return window.Capacitor && window.Capacitor.Plugins ? window.Capacitor.Plugins[name] : null;
    } catch (_) {
      return null;
    }
  }

  async function syncPlayGamesAchievement(id) {
    const pg = getPlugin('PlayGames');
    if (pg && typeof pg.unlockAchievement === 'function') {
      try { await pg.unlockAchievement({ id }); } catch (_) {}
    }
  }

  async function syncPlayGamesLeaderboard(id, score) {
    const pg = getPlugin('PlayGames');
    if (pg && typeof pg.submitScore === 'function') {
      try { await pg.submitScore({ id, score: Math.round(score) }); } catch (_) {}
    }
  }

  let billingCatalog = null;
  async function loadBillingCatalog() {
    if (billingCatalog) return billingCatalog;
    try {
      const res = await fetch('play-billing-skus.json');
      if (res.ok) billingCatalog = await res.json();
    } catch (_) {}
    return billingCatalog;
  }

  async function purchaseCosmeticPack(productId) {
    const pb = getPlugin('PlayBilling');
    if (pb && typeof pb.purchase === 'function') {
      try {
        const r = await pb.purchase({ productId });
        if (r && r.ok) {
          const cat = await loadBillingCatalog();
          const sku = cat && cat.skus ? cat.skus.find((s) => s.productId === productId) : null;
          if (sku && Array.isArray(sku.grants)) {
            for (const g of sku.grants) {
              if (!p3.ownedCosmetics.includes(g)) p3.ownedCosmetics.push(g);
            }
          }
          if (r.purchaseToken && typeof pb.finishPurchase === 'function') {
            await pb.finishPurchase({ productId, purchaseToken: r.purchaseToken });
          }
          saveState(p3);
          showToast('Cosmetic pack unlocked! Thank you for supporting Level 29 ENT.');
          renderModalBody();
          return;
        }
      } catch (_) {}
    }
    showToast('Optional cosmetic packs activate in the Google Play build — or unlock free via in-game milestones!');
  }

  // ==================== DOM OVERLAYS ====================
  const vignetteEl = document.createElement('div');
  vignetteEl.id = 'l29P3LanternVignette';
  document.body.appendChild(vignetteEl);

  const jumpFlashEl = document.createElement('div');
  jumpFlashEl.id = 'l29P3JumpFlash';
  document.body.appendChild(jumpFlashEl);

  const toastEl = document.createElement('div');
  toastEl.className = 'l29p3-toast';
  toastEl.setAttribute('role', 'status');
  document.body.appendChild(toastEl);

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  // Compact HUD Dock
  const dockEl = document.createElement('div');
  dockEl.id = 'l29P3Dock';
  dockEl.innerHTML =
    '<button type="button" class="l29p3-pill" id="l29P3LanternBtn" title="Toggle Bayou Lantern (L)">' +
      '<span id="l29P3LanternText">LANTERN 88%</span>' +
    '</button>' +
    '<button type="button" class="l29p3-pill" id="l29P3HubBtn" title="Open Survival Hub (H)">' +
      '<img src="' + LOGO_PATH + '" alt="Level 29 ENT">' +
      '<span>SURVIVAL HUB</span>' +
    '</button>';
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend']) {
    dockEl.addEventListener(ev, (e) => e.stopPropagation());
  }
  document.body.appendChild(dockEl);

  const speedrunHudEl = document.createElement('div');
  speedrunHudEl.id = 'l29P3SpeedrunHud';
  document.body.appendChild(speedrunHudEl);

  // Dramatic Chapter Intro Card
  const chapterEl = document.createElement('div');
  chapterEl.id = 'l29P3ChapterCard';
  chapterEl.setAttribute('role', 'dialog');
  chapterEl.setAttribute('aria-label', 'Chapter Introduction');
  document.body.appendChild(chapterEl);

  function showChapterIntro(chapterId) {
    const ch = Core.CHAPTER_INTROS.find((c) => c.id === chapterId) || Core.CHAPTER_INTROS[0];
    if (!p3.settings.chapterIntrosSeen.includes(ch.id)) {
      p3.settings.chapterIntrosSeen.push(ch.id);
      saveState(p3);
    }
    chapterEl.innerHTML =
      '<div class="l29p3-chapter-inner" style="border-color:' + ch.accent + '">' +
        '<img class="l29p3-chapter-logo" src="' + LOGO_PATH + '" alt="Level 29 Entertainment">' +
        '<div class="l29p3-chapter-num" style="color:' + ch.accent + '">' + ch.number + '</div>' +
        '<h2 class="l29p3-chapter-title">' + ch.title + '</h2>' +
        '<p class="l29p3-chapter-sub">' + ch.subtitle + '</p>' +
        '<div class="l29p3-cast-chip">STARRING: ' + ch.featuredCast + ' · ' + ch.castRole + '</div><br>' +
        '<button type="button" class="l29p3-btn" id="l29P3ChapterDismiss">Enter Chapter</button>' +
      '</div>';
    chapterEl.classList.add('open');
    const btn = chapterEl.querySelector('#l29P3ChapterDismiss');
    if (btn) btn.addEventListener('click', () => chapterEl.classList.remove('open'));
    clearTimeout(chapterTimer);
    chapterTimer = setTimeout(() => chapterEl.classList.remove('open'), 6500);
  }

  // Survival Hub Modal
  const modalEl = document.createElement('div');
  modalEl.id = 'l29P3Modal';
  modalEl.setAttribute('role', 'dialog');
  modalEl.setAttribute('aria-modal', 'true');
  modalEl.setAttribute('aria-label', 'Blood in the Bayou Survival Hub');
  modalEl.innerHTML =
    '<div class="l29p3-panel">' +
      '<div class="l29p3-header">' +
        '<div class="l29p3-brand">' +
          '<img src="' + LOGO_PATH + '" alt="Level 29 ENT">' +
          '<div><h2>Blood in the Bayou · Survival Hub</h2><p>Level 29 Entertainment · Houston, TX</p></div>' +
        '</div>' +
        '<button type="button" class="l29p3-close" id="l29P3CloseBtn">CLOSE</button>' +
      '</div>' +
      '<div class="l29p3-tabs" id="l29P3Tabs">' +
        '<button type="button" class="l29p3-tab active" data-tab="crafting">Crafting & Cabin</button>' +
        '<button type="button" class="l29p3-tab" data-tab="endless">Endless Bayou</button>' +
        '<button type="button" class="l29p3-tab" data-tab="endings">Endings</button>' +
        '<button type="button" class="l29p3-tab" data-tab="journal">Lore & Bestiary</button>' +
        '<button type="button" class="l29p3-tab" data-tab="play">Play & Gear</button>' +
        '<button type="button" class="l29p3-tab" data-tab="promo">More Level 29</button>' +
      '</div>' +
      '<div class="l29p3-body" id="l29P3Body"></div>' +
    '</div>';
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend']) {
    modalEl.addEventListener(ev, (e) => e.stopPropagation());
  }
  document.body.appendChild(modalEl);

  // ==================== SCORECARD CANVAS PNG EXPORT ====================
  function exportSurvivalScorecardPng() {
    const cv = document.createElement('canvas');
    cv.width = 900;
    cv.height = 1125;
    const g = cv.getContext('2d');
    if (!g) return null;

    const grad = g.createLinearGradient(0, 0, 0, 1125);
    grad.addColorStop(0, '#0a1216');
    grad.addColorStop(0.55, '#131d21');
    grad.addColorStop(1, '#070a0c');
    g.fillStyle = grad;
    g.fillRect(0, 0, 900, 1125);

    const goldBorder = p3.ownedCosmetics.includes('skin_gold_scorecard_frame');
    g.strokeStyle = goldBorder ? '#ffd86b' : '#f0c45a';
    g.lineWidth = goldBorder ? 12 : 6;
    g.strokeRect(26, 26, 848, 1073);

    g.fillStyle = '#f0c45a';
    g.font = 'bold 26px monospace';
    g.textAlign = 'center';
    g.fillText('LEVEL 29 ENTERTAINMENT PRESENTS', 450, 96);

    g.fillStyle = '#ffffff';
    g.font = 'bold 58px sans-serif';
    g.fillText('BLOOD IN THE BAYOU', 450, 170);

    g.fillStyle = '#5ad1c4';
    g.font = 'bold 28px monospace';
    g.fillText('ENDLESS BAYOU SURVIVAL SCORECARD', 450, 220);

    const stats = [
      ['BEST WAVE REACHED', String(Math.max(p3.endless.wave, p3.endless.bestWave, 1))],
      ['SURVIVAL SCORE', String(Math.max(p3.endless.score, p3.endless.bestScore))],
      ['SURVIVAL TIME', Core.formatDurationMs(Math.max(p3.endless.elapsedMs, p3.endless.bestTimeMs))],
      ['MAX KILL STREAK', 'x' + Math.max(1, p3.endless.multiplier) + ' (' + p3.endless.maxStreak + ' kills)'],
      ['CABIN DEFENSE LVL', Core.getCabinTotalLevel(p3) + ' / 9'],
      ['ENDINGS UNLOCKED', p3.endingsUnlocked.length + ' / 3']
    ];

    let y = 390;
    for (const [label, val] of stats) {
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.fillRect(85, y - 42, 730, 74);
      g.strokeStyle = 'rgba(240,196,90,0.35)';
      g.lineWidth = 2;
      g.strokeRect(85, y - 42, 730, 74);
      g.textAlign = 'left';
      g.fillStyle = '#b9c6cd';
      g.font = 'bold 22px monospace';
      g.fillText(label, 115, y + 4);
      g.textAlign = 'right';
      g.fillStyle = '#ffe299';
      g.font = 'bold 30px monospace';
      g.fillText(val, 785, y + 6);
      y += 96;
    }

    g.textAlign = 'center';
    g.fillStyle = '#cdd6dc';
    g.font = 'bold 22px monospace';
    g.fillText('FEATURING MARCEL BROUSSARD · LEON GUIDRY · ODETTE BAPTISTE', 450, 1005);
    g.fillStyle = '#f0c45a';
    g.font = 'bold 26px monospace';
    g.fillText('level29ent.com · Houston, TX', 450, 1055);

    const finalize = () => {
      try {
        const url = cv.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = 'level29-blood-in-the-bayou-scorecard.png';
        a.click();
        showToast('Level 29 ENT Survival Scorecard PNG exported!');
      } catch (_) {
        showToast('Scorecard rendered.');
      }
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      g.drawImage(img, 395, 245, 110, 110);
      finalize();
    };
    img.onerror = finalize;
    img.src = LOGO_PATH;
    return cv;
  }

  // ==================== MODAL RENDERING ====================
  function renderModalBody() {
    const body = modalEl.querySelector('#l29P3Body');
    if (!body) return;

    if (activeTab === 'crafting') {
      const inv = p3.inventory;
      const maxI = Core.getMaxCabinIntegrity(p3);
      let html =
        '<div class="l29p3-statbar">' +
          '<span class="l29p3-stat">Wood: ' + inv.wood + '</span>' +
          '<span class="l29p3-stat">Herbs: ' + inv.herbs + '</span>' +
          '<span class="l29p3-stat">Cells: ' + inv.cells + '</span>' +
          '<span class="l29p3-stat">Ammo Parts: ' + inv.ammoParts + '</span>' +
          '<span class="l29p3-stat">Lantern: ' + Math.round(p3.lantern.battery) + '% (' + (p3.lantern.on ? 'ON' : 'OFF') + ')</span>' +
          '<span class="l29p3-stat">Cabin: ' + p3.cabin.integrity + '/' + maxI + '</span>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px">' +
          '<button type="button" class="l29p3-btn" data-act="scavenge">Scavenge Bayou Supplies</button>' +
          '<button type="button" class="l29p3-btn secondary" data-act="toggle-lantern">Toggle Lantern</button>' +
          '<button type="button" class="l29p3-btn secondary" data-act="use-flare">Deploy Flare (' + (inv.flares || 0) + ')</button>' +
          '<button type="button" class="l29p3-btn secondary" data-act="test-jumpscare">Test Horror Stinger</button>' +
        '</div>' +
        '<h3 style="margin:6px 0 8px;font-size:13px;color:#f0c45a;text-transform:uppercase">Survival Workbench</h3>' +
        '<div class="l29p3-grid">';

      for (const r of Object.values(Core.CRAFT_RECIPES)) {
        const can = Core.hasResources(inv, r.cost);
        const costStr = Object.entries(r.cost).map(([k, v]) => v + ' ' + k).join(' · ');
        html +=
          '<div class="l29p3-card">' +
            '<h3>' + r.name + '</h3>' +
            '<p>' + r.desc + '</p>' +
            '<p style="color:#f0c45a;font-family:monospace">Cost: ' + costStr + '</p>' +
            '<button type="button" class="l29p3-btn" data-craft="' + r.id + '"' + (can ? '' : ' disabled') + '>Craft</button>' +
          '</div>';
      }

      html += '</div><h3 style="margin:14px 0 8px;font-size:13px;color:#f0c45a;text-transform:uppercase">Cabin Defense Upgrades (Persistent)</h3><div class="l29p3-grid">';
      for (const up of Object.values(Core.CABIN_UPGRADES)) {
        const lvl = p3.cabin[up.id] || 0;
        const maxed = lvl >= up.maxLevel;
        const cost = maxed ? null : up.costs[lvl];
        const can = cost ? Core.hasResources(inv, cost) : false;
        const costStr = cost ? Object.entries(cost).map(([k, v]) => v + ' ' + k).join(' · ') : 'MAXED';
        html +=
          '<div class="l29p3-card">' +
            '<span class="l29p3-badge">LVL ' + lvl + ' / ' + up.maxLevel + '</span>' +
            '<h3>' + up.name + '</h3>' +
            '<p>' + up.desc + '</p>' +
            '<p style="color:#f0c45a;font-family:monospace">' + (maxed ? 'Fortification Complete' : 'Next: ' + costStr) + '</p>' +
            '<button type="button" class="l29p3-btn" data-upgrade="' + up.id + '"' + (can ? '' : ' disabled') + '>' + (maxed ? 'Max Level' : 'Upgrade') + '</button>' +
          '</div>';
      }
      html += '</div>';
      body.innerHTML = html;
      return;
    }

    if (activeTab === 'endless') {
      const e = p3.endless;
      const spec = Core.getEndlessWaveSpec(Math.max(1, e.wave));
      body.innerHTML =
        '<div class="l29p3-statbar">' +
          '<span class="l29p3-stat">Status: ' + (e.active ? 'LIVE · WAVE ' + e.wave : (e.unlocked || e.streamerPreview ? 'UNLOCKED' : 'LOCKED')) + '</span>' +
          '<span class="l29p3-stat">Best Wave: ' + e.bestWave + '</span>' +
          '<span class="l29p3-stat">Best Score: ' + e.bestScore + '</span>' +
          '<span class="l29p3-stat">Streak Mult: x' + e.multiplier + '</span>' +
          '<span class="l29p3-stat">Time: ' + Core.formatDurationMs(e.elapsedMs) + '</span>' +
        '</div>' +
        '<div class="l29p3-card" style="margin-bottom:12px">' +
          '<span class="l29p3-badge">STREAMER & YOUTUBER MODE</span>' +
          '<h3>Endless Bayou Survival</h3>' +
          '<p>Survive escalating waves of Bayou Crawlers, Swamp Stalkers, Mist Brutes, and Boss Waves every 5 rounds. Chain kills to push your multiplier up to x5 and export your official Level 29 ENT Scorecard PNG.</p>' +
          '<p style="color:#9bf5ea;font-family:monospace">' + spec.label + ' · Threats: ' + spec.creatures.join(', ') + '</p>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">' +
            (!e.active
              ? '<button type="button" class="l29p3-btn" data-act="start-endless">' + (e.unlocked || e.streamerPreview ? 'Start Endless Wave 1' : 'Unlock Streamer Preview & Start') + '</button>'
              : '<button type="button" class="l29p3-btn" data-act="endless-kill">Record Wave Elimination (+1)</button><button type="button" class="l29p3-btn secondary" data-act="stop-endless">End Run & Save Best</button>') +
            '<button type="button" class="l29p3-btn secondary" data-act="export-scorecard">Export Level 29 Scorecard (PNG)</button>' +
          '</div>' +
        '</div>';
      return;
    }

    if (activeTab === 'endings') {
      let html =
        '<div class="l29p3-statbar">' +
          '<span class="l29p3-stat">Endings Unlocked: ' + p3.endingsUnlocked.length + ' / 3</span>' +
          '<span class="l29p3-stat">Marcel: ' + (p3.alliesRescued['tylan-johnson'] ? 'RALLIED' : 'IN FIELD') + '</span>' +
          '<span class="l29p3-stat">Leon: ' + (p3.alliesRescued['sylus-zawicki'] ? 'RALLIED' : 'IN FIELD') + '</span>' +
          '<span class="l29p3-stat">Odette: ' + (p3.alliesRescued['jhanet-wilson'] ? 'RALLIED' : 'IN FIELD') + '</span>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">' +
          '<button type="button" class="l29p3-btn secondary" data-ally="tylan-johnson">Rally Marcel Broussard</button>' +
          '<button type="button" class="l29p3-btn secondary" data-ally="sylus-zawicki">Rally Leon Guidry</button>' +
          '<button type="button" class="l29p3-btn secondary" data-ally="jhanet-wilson">Rally Odette Baptiste</button>' +
          '<button type="button" class="l29p3-btn" data-act="resolve-ending">Evaluate Story Ending</button>' +
        '</div>' +
        '<div class="l29p3-grid">';

      for (const end of Object.values(Core.ENDINGS)) {
        const got = p3.endingsUnlocked.includes(end.id);
        html +=
          '<div class="l29p3-card" style="border-color:' + (got ? end.accent : 'rgba(255,255,255,0.1)') + '">' +
            '<span class="l29p3-badge">' + (got ? 'UNLOCKED · ' + end.badge : 'LOCKED') + '</span>' +
            '<h3>' + end.title + '</h3>' +
            '<p style="color:#ffe299">' + end.tagline + '</p>' +
            '<p>' + end.summary + '</p>' +
          '</div>';
      }
      html += '</div><h3 style="margin:14px 0 8px;font-size:13px;color:#f0c45a;text-transform:uppercase">Dramatic Chapter Intros</h3><div style="display:flex;flex-wrap:wrap;gap:8px">';
      for (const ch of Core.CHAPTER_INTROS) {
        html += '<button type="button" class="l29p3-btn secondary" data-chapter="' + ch.id + '">' + ch.number + ': ' + ch.title + '</button>';
      }
      html += '</div>';
      body.innerHTML = html;
      return;
    }

    if (activeTab === 'journal') {
      const comp = Core.getJournalCompletion(p3);
      let html =
        '<div class="l29p3-statbar">' +
          '<span class="l29p3-stat">Journal Completion: ' + comp.percent + '%</span>' +
          '<span class="l29p3-stat">Lore Notes: ' + comp.loreFound + '/' + comp.loreTotal + '</span>' +
          '<span class="l29p3-stat">Bestiary: ' + comp.bestiarySeen + '/' + comp.bestiaryTotal + '</span>' +
          '<span class="l29p3-stat">3D Cast Dossiers: ' + comp.castCount + '/' + Core.CAST_DOSSIERS.length + '</span>' +
        '</div>' +
        '<h3 style="margin:4px 0 8px;font-size:13px;color:#f0c45a;text-transform:uppercase">3D Cast Dossiers</h3><div class="l29p3-grid">';
      for (const c of Core.CAST_DOSSIERS) {
        html += '<div class="l29p3-card"><span class="l29p3-badge">' + c.landmark + '</span><h3>' + c.name + '</h3><p style="color:#ffe299">' + c.role + '</p><p>' + c.bio + '</p></div>';
      }
      html += '</div><h3 style="margin:14px 0 8px;font-size:13px;color:#f0c45a;text-transform:uppercase">Bayou Bestiary</h3><div class="l29p3-grid">';
      for (const b of Core.BESTIARY) {
        const seen = p3.bestiarySeen.includes(b.id);
        html += '<div class="l29p3-card"><span class="l29p3-badge">' + b.threat + '</span><h3>' + b.name + '</h3><p style="color:#9bf5ea">' + b.habitat + '</p><p>' + (seen ? b.tip : 'Encounter in the bayou or Endless waves to unlock tactical notes.') + '</p></div>';
      }
      html += '</div><h3 style="margin:14px 0 8px;font-size:13px;color:#f0c45a;text-transform:uppercase">Collectible Lore Notes</h3><div class="l29p3-grid">';
      for (const n of Core.LORE_NOTES) {
        const found = p3.loreFound.includes(n.id);
        html += '<div class="l29p3-card"><span class="l29p3-badge">CH ' + n.chapter + ' · ' + n.location + '</span><h3>' + (found ? n.title : 'Undiscovered Note') + '</h3><p>' + (found ? n.text : 'Scavenge supplies across the parish to uncover this lore note.') + '</p></div>';
      }
      html += '</div>';
      body.innerHTML = html;
      return;
    }

    if (activeTab === 'play') {
      const sr = p3.speedrun;
      let html =
        '<div class="l29p3-grid" style="margin-bottom:12px">' +
          '<div class="l29p3-card">' +
            '<span class="l29p3-badge">SPEEDRUN TIMER</span>' +
            '<h3>' + Core.formatDurationMs(sr.elapsedMs) + '</h3>' +
            '<p>Personal Best: ' + (sr.bestMs !== null ? Core.formatDurationMs(sr.bestMs) : 'Not Set') + '</p>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px">' +
              '<button type="button" class="l29p3-btn" data-act="toggle-speedrun">' + (sr.enabled ? 'Hide HUD Timer' : 'Show HUD Timer') + '</button>' +
              '<button type="button" class="l29p3-btn secondary" data-act="start-speedrun">' + (sr.running ? 'Pause' : 'Start Run') + '</button>' +
              '<button type="button" class="l29p3-btn secondary" data-act="reset-speedrun">Reset</button>' +
            '</div>' +
          '</div>' +
          '<div class="l29p3-card">' +
            '<span class="l29p3-badge">AUDIO & HAPTICS</span>' +
            '<h3>Horror Immersion Settings</h3>' +
            '<p>Directional swamp audio, jump-scare stingers, and mobile tactile haptics.</p>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px">' +
              '<button type="button" class="l29p3-btn secondary" data-act="toggle-audio">Swamp Audio: ' + (p3.settings.horrorAudio ? 'ON' : 'OFF') + '</button>' +
              '<button type="button" class="l29p3-btn secondary" data-act="toggle-haptics">Haptics: ' + (p3.settings.haptics ? 'ON' : 'OFF') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<h3 style="margin:6px 0 8px;font-size:13px;color:#f0c45a;text-transform:uppercase">Google Play Achievements (' + p3.achievements.length + ' / 10)</h3>' +
        '<div class="l29p3-statbar">' +
          (p3.achievements.length ? p3.achievements.map((a) => '<span class="l29p3-stat">★ ' + a + '</span>').join('') : '<span class="l29p3-stat">Craft, survive, or unlock an ending to earn achievements</span>') +
        '</div>' +
        '<h3 style="margin:12px 0 8px;font-size:13px;color:#f0c45a;text-transform:uppercase">Optional Cosmetic Gear Packs (Zero Pay-to-Win)</h3>' +
        '<p style="font-size:12px;color:#b9c6cd;margin:0 0 10px">100% cosmetic & supporter items. Every mode, upgrade, and ending is completely free to beat, and skins can also be earned through in-game milestones.</p>' +
        '<div class="l29p3-grid">' +
          '<div class="l29p3-card"><span class="l29p3-badge">COSMETIC · $0.99</span><h3>Creole Brass Lantern Skin</h3><p>Warm antique brass finish. Free milestone: Unlock 1 Ending or Endless Wave 5.</p><button type="button" class="l29p3-btn" data-sku="bayou_brass_lantern_skin">' + (p3.ownedCosmetics.includes('skin_brass_lantern') ? 'OWNED' : 'Get Pack') + '</button></div>' +
          '<div class="l29p3-card"><span class="l29p3-badge">COSMETIC · $1.99</span><h3>Bayou Nightwatch Gear Pack</h3><p>Midnight HUD trim & emblem. Free milestone: Craft 10 items.</p><button type="button" class="l29p3-btn" data-sku="creole_hunter_outfit_pack">' + (p3.ownedCosmetics.includes('skin_nightwatch_hud') ? 'OWNED' : 'Get Pack') + '</button></div>' +
          '<div class="l29p3-card"><span class="l29p3-badge">COSMETIC · $1.99</span><h3>Safe Haven Gold Crest</h3><p>Gold Level 29 scorecard frame. Free milestone: Cabin Level 6.</p><button type="button" class="l29p3-btn" data-sku="gold_cabin_emblem_pack">' + (p3.ownedCosmetics.includes('skin_gold_scorecard_frame') ? 'OWNED' : 'Get Pack') + '</button></div>' +
          '<div class="l29p3-card"><span class="l29p3-badge">SUPPORTER · $3.99</span><h3>Level 29 ENT Supporter Pack</h3><p>All 3 cosmetic skins + Supporter Crest. Free milestone: All 3 Endings.</p><button type="button" class="l29p3-btn" data-sku="level29_supporter_bundle">' + (p3.ownedCosmetics.includes('badge_l29_supporter') ? 'OWNED' : 'Support Studio') + '</button></div>' +
        '</div>';
      body.innerHTML = html;
      return;
    }

    // Cross-Promo Hub ("More from Level 29 Entertainment")
    let html =
      '<div class="l29p3-card" style="display:flex;align-items:center;gap:12px;margin-bottom:12px">' +
        '<img src="' + LOGO_PATH + '" alt="Level 29 Entertainment" style="width:52px;height:52px;object-fit:contain;flex-shrink:0">' +
        '<div><h3 style="margin:0">More from Level 29 Entertainment</h3><p style="margin:3px 0 0">Independent games, film, 4K commercial video, and music from Houston, TX · Zero third-party ad tracking.</p></div>' +
      '</div><div class="l29p3-grid">';
    for (const g of Core.CROSS_PROMO_GAMES) {
      html +=
        '<div class="l29p3-card">' +
          '<span class="l29p3-badge">' + g.badge + '</span>' +
          '<h3>' + g.title + '</h3>' +
          '<p style="color:#ffe299">' + g.genre + '</p>' +
          '<p>' + g.tagline + '</p>' +
          '<a class="l29p3-btn" href="' + g.url + '" target="_blank" rel="noopener noreferrer">Visit ' + (g.id === 'godlight' ? 'godlight.app' : g.id === 'level29-hub' ? 'level29ent.com/beta' : 'level29ent.com') + '</a>' +
        '</div>';
    }
    html += '</div>';
    body.innerHTML = html;
  }

  function openHub(tab) {
    if (tab) activeTab = tab;
    horrorAudio.startAmbience();
    modalEl.classList.add('open');
    for (const t of modalEl.querySelectorAll('.l29p3-tab')) {
      t.classList.toggle('active', t.dataset.tab === activeTab);
    }
    renderModalBody();
  }

  function closeHub() {
    modalEl.classList.remove('open');
  }

  // ==================== EVENT HANDLERS ====================
  dockEl.querySelector('#l29P3HubBtn').addEventListener('click', () => openHub());
  dockEl.querySelector('#l29P3LanternBtn').addEventListener('click', () => {
    horrorAudio.startAmbience();
    if (p3.lantern.battery <= 0) {
      showToast('Lantern battery empty! Craft a Battery Cell in the Survival Hub.');
      return;
    }
    p3.lantern.on = !p3.lantern.on;
    triggerHaptic('lantern');
    saveState(p3);
    updateHudDisplay();
  });

  modalEl.querySelector('#l29P3CloseBtn').addEventListener('click', closeHub);
  modalEl.addEventListener('click', (e) => {
    if (e.target === modalEl) closeHub();
  });

  modalEl.querySelector('#l29P3Tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.l29p3-tab');
    if (!btn) return;
    openHub(btn.dataset.tab);
  });

  modalEl.querySelector('#l29P3Body').addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    const craftId = btn.dataset.craft;
    if (craftId) {
      const res = Core.craftItem(p3, craftId);
      if (res.ok) {
        triggerHaptic('craft');
        if (res.effect.heal && typeof player !== 'undefined' && player && typeof player.hp === 'number') {
          player.hp = Math.min(player.maxHp || 100, player.hp + res.effect.heal);
        }
        for (const a of res.newlyUnlocked) syncPlayGamesAchievement(a);
        saveState(p3);
        showToast('Crafted ' + Core.CRAFT_RECIPES[craftId].name + '!');
        renderModalBody();
      } else {
        showToast(res.error);
      }
      return;
    }

    const upId = btn.dataset.upgrade;
    if (upId) {
      const res = Core.upgradeCabin(p3, upId);
      if (res.ok) {
        triggerHaptic('craft');
        for (const a of res.newlyUnlocked) syncPlayGamesAchievement(a);
        saveState(p3);
        showToast(Core.CABIN_UPGRADES[upId].name + ' upgraded to Level ' + res.level + '!');
        renderModalBody();
      } else {
        showToast(res.error);
      }
      return;
    }

    const allyId = btn.dataset.ally;
    if (allyId && allyId in p3.alliesRescued) {
      p3.alliesRescued[allyId] = true;
      triggerHaptic('craft');
      saveState(p3);
      showToast('Ally rallied for the Safe Haven finale!');
      renderModalBody();
      return;
    }

    const chId = btn.dataset.chapter;
    if (chId) {
      closeHub();
      showChapterIntro(chId);
      return;
    }

    const sku = btn.dataset.sku;
    if (sku) {
      purchaseCosmeticPack(sku);
      return;
    }

    const act = btn.dataset.act;
    if (act === 'scavenge') {
      const r = Core.scavenge(p3);
      triggerHaptic('craft');
      saveState(p3);
      showToast(
        'Scavenged +' + r.found.wood + ' wood, +' + r.found.herbs + ' herbs, +' + r.found.cells + ' cells' +
        (r.discoveredLore ? ' · Lore Found: ' + r.discoveredLore.title : '')
      );
      renderModalBody();
    } else if (act === 'toggle-lantern') {
      p3.lantern.on = !p3.lantern.on && p3.lantern.battery > 0;
      triggerHaptic('lantern');
      saveState(p3);
      renderModalBody();
    } else if (act === 'use-flare') {
      if ((p3.inventory.flares || 0) <= 0) {
        showToast('No Flares left — craft one at the Survival Workbench.');
        return;
      }
      p3.inventory.flares--;
      triggerHaptic('hit');
      saveState(p3);
      showToast('Bayou Flare deployed! Nearby mist threats pushed back.');
      renderModalBody();
    } else if (act === 'test-jumpscare') {
      horrorAudio.triggerJumpScare('Bayou Stalker in the fog!', Math.random() * 1.4 - 0.7);
    } else if (act === 'start-endless') {
      const r = Core.startEndlessMode(p3, { streamerPreview: true });
      if (r.ok) {
        triggerHaptic('wave');
        saveState(p3);
        showToast('Endless Bayou Survival started — Wave 1!');
        renderModalBody();
      }
    } else if (act === 'endless-kill') {
      const r = Core.recordEndlessKill(p3, 1);
      if (r.ok) {
        triggerHaptic(r.advanced ? 'wave' : 'hit');
        if (r.advanced && r.isBossWave) {
          horrorAudio.triggerJumpScare('BOSS WAVE ' + r.wave + ' — BAYOU ALPHA!', 0);
        }
        for (const a of r.newlyUnlocked) syncPlayGamesAchievement(a);
        syncPlayGamesLeaderboard('endless_best_wave', p3.endless.bestWave);
        saveState(p3);
        renderModalBody();
      }
    } else if (act === 'stop-endless') {
      p3.endless.active = false;
      syncPlayGamesLeaderboard('endless_best_wave', p3.endless.bestWave);
      saveState(p3);
      showToast('Endless run saved! Best Wave: ' + p3.endless.bestWave);
      renderModalBody();
    } else if (act === 'export-scorecard') {
      exportSurvivalScorecardPng();
    } else if (act === 'resolve-ending') {
      const r = Core.evaluateEnding(p3);
      triggerHaptic('ending');
      for (const a of r.newlyUnlocked) syncPlayGamesAchievement(a);
      saveState(p3);
      showToast('ENDING UNLOCKED: ' + r.ending.title + ' (' + r.unlockedCount + '/3)');
      renderModalBody();
    } else if (act === 'toggle-speedrun') {
      p3.speedrun.enabled = !p3.speedrun.enabled;
      saveState(p3);
      updateHudDisplay();
      renderModalBody();
    } else if (act === 'start-speedrun') {
      p3.speedrun.enabled = true;
      p3.speedrun.running = !p3.speedrun.running;
      saveState(p3);
      updateHudDisplay();
      renderModalBody();
    } else if (act === 'reset-speedrun') {
      p3.speedrun.elapsedMs = 0;
      p3.speedrun.splits = {};
      p3.speedrun.running = false;
      saveState(p3);
      updateHudDisplay();
      renderModalBody();
    } else if (act === 'toggle-audio') {
      p3.settings.horrorAudio = !p3.settings.horrorAudio;
      if (p3.settings.horrorAudio) horrorAudio.startAmbience();
      saveState(p3);
      renderModalBody();
    } else if (act === 'toggle-haptics') {
      p3.settings.haptics = !p3.settings.haptics;
      saveState(p3);
      renderModalBody();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === 'l' || e.key === 'L') {
      dockEl.querySelector('#l29P3LanternBtn').click();
    } else if (e.key === 'F4') {
      p3.speedrun.enabled = !p3.speedrun.enabled;
      updateHudDisplay();
    } else if (e.key === 'Escape' && modalEl.classList.contains('open')) {
      closeHub();
    }
  });

  function updateHudDisplay() {
    const lBtn = dockEl.querySelector('#l29P3LanternBtn');
    const lTxt = dockEl.querySelector('#l29P3LanternText');
    const pct = Math.round(p3.lantern.battery);
    if (lTxt) {
      lTxt.textContent = p3.endless.active
        ? 'W' + p3.endless.wave + ' · x' + p3.endless.multiplier + ' · LNT ' + pct + '%'
        : 'LANTERN ' + pct + '%';
    }
    if (lBtn) {
      lBtn.classList.toggle('low', pct < 25 || !p3.lantern.on);
      lBtn.classList.toggle('active-mode', p3.endless.active);
    }

    if (p3.speedrun.enabled) {
      speedrunHudEl.classList.add('show');
      speedrunHudEl.textContent = 'SPEEDRUN ' + Core.formatDurationMs(p3.speedrun.elapsedMs);
    } else {
      speedrunHudEl.classList.remove('show');
    }
  }

  // ==================== MAIN LOOP INTEGRATION ====================
  function stepPhase3(dt) {
    const playing = typeof state !== 'undefined' && state === 'play';
    if (playing) {
      const lState = Core.stepLantern(p3, dt);
      const isBrass = p3.ownedCosmetics.includes('skin_brass_lantern');
      if (p3.lantern.on && !lState.low) {
        vignetteEl.style.background = isBrass
          ? 'radial-gradient(circle at 50% 50%, rgba(255,210,110,0.06) 35%, rgba(4,8,10,' + lState.darkness.toFixed(2) + ') 100%)'
          : 'radial-gradient(circle at 50% 50%, transparent 40%, rgba(4,8,10,' + lState.darkness.toFixed(2) + ') 100%)';
      } else {
        vignetteEl.style.background = 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0.12) 25%, rgba(2,4,6,' + lState.darkness.toFixed(2) + ') 100%)';
      }
      vignetteEl.style.opacity = '1';

      if (p3.endless.active) Core.stepEndlessTimer(p3, dt * 1000);
      if (p3.speedrun.running) p3.speedrun.elapsedMs += dt * 1000;

      // Sync live zombie eliminations & close-range ambush jump-scares
      if (typeof zombies !== 'undefined' && Array.isArray(zombies)) {
        let deadCount = 0;
        let closeAmbush = false;
        const hasPlayer = typeof player !== 'undefined' && player && !player.dead;
        for (let i = 0; i < zombies.length; i++) {
          const z = zombies[i];
          if (!z) continue;
          if (!z.alive) deadCount++;
          else if (hasPlayer && Math.hypot(z.x - player.x, z.y - player.y) < 16) {
            closeAmbush = true;
          }
        }
        if (deadCount > lastZombieKillCount) {
          const diff = deadCount - lastZombieKillCount;
          p3.totalKills += diff;
          if (p3.endless.active) Core.recordEndlessKill(p3, diff);
        }
        lastZombieKillCount = deadCount;
        if (closeAmbush) {
          horrorAudio.triggerJumpScare('Swamp Stalker Ambush!', (Math.random() * 1.4) - 0.7);
        }
      }

      const threat = (lState.low ? 0.55 : 0.15) + (p3.endless.active ? Math.min(0.45, p3.endless.wave * 0.06) : 0);
      horrorAudio.step(dt, threat);
    } else {
      vignetteEl.style.opacity = '0';
    }
    updateHudDisplay();
  }

  if (typeof startGame === 'function') {
    const _baseStart = startGame;
    startGame = function () {
      const r = _baseStart.apply(this, arguments);
      horrorAudio.startAmbience();
      if (!p3.settings.chapterIntrosSeen.includes('ch1')) {
        setTimeout(() => showChapterIntro('ch1'), 450);
      }
      return r;
    };
  }

  if (typeof render === 'function') {
    const _baseRender = render;
    render = function () {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameT) / 1000));
      lastFrameT = now;
      stepPhase3(dt);
      return _baseRender.apply(this, arguments);
    };
  }

  updateHudDisplay();

  window.level29Phase3 = {
    get state() { return p3; },
    openHub,
    closeHub,
    showChapterIntro,
    triggerJumpScare: (reason, pan) => horrorAudio.triggerJumpScare(reason, pan),
    triggerHaptic,
    exportScorecard: exportSurvivalScorecardPng,
    save: () => saveState(p3)
  };
})();
