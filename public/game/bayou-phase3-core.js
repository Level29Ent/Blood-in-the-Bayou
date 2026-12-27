'use strict';
/**
 * Blood in the Bayou — Phase 3 Survival & Retention Core (Level 29 Entertainment)
 * Pure, deterministic state engine shared by browser runtime and Node unit tests.
 */
(function () {
  const STORAGE_KEY = 'level29.bayou.phase3.v1';

  const CHAPTER_INTROS = [
    {
      id: 'ch1',
      number: 'CHAPTER I',
      title: 'The Fog Over Natchez',
      subtitle: 'Marcel Broussard holds the opening block as the mist creeps off the river.',
      featuredCast: 'Marcel Broussard',
      castRole: 'Opening Block Scout · Natchez Streetfront',
      accent: '#f0c45a'
    },
    {
      id: 'ch2',
      number: 'CHAPTER II',
      title: 'Market of Shadows',
      subtitle: 'Leon Guidry guards the last clean rations along the Bayou Plaza Promenade.',
      featuredCast: 'Leon Guidry',
      castRole: 'Bayou Plaza Quartermaster · Market Promenade',
      accent: '#e07a3c'
    },
    {
      id: 'ch3',
      number: 'CHAPTER III',
      title: 'Last Light on the Riverfront',
      subtitle: 'Odette Baptiste tends the quarantine line while the lantern batteries run thin.',
      featuredCast: 'Odette Baptiste',
      castRole: 'Riverfront Survivor · Quarantine Medic',
      accent: '#5ad1c4'
    },
    {
      id: 'ch4',
      number: 'CHAPTER IV',
      title: 'Reckoning in the Mist',
      subtitle: 'Marcel, Leon, and Odette rally at the cabin before the bayou night peaks.',
      featuredCast: 'Marcel Broussard · Leon Guidry · Odette Baptiste',
      castRole: 'Full Bayou Cast · Safe Haven Finale',
      accent: '#e64545'
    }
  ];

  const CRAFT_RECIPES = {
    medkit: {
      id: 'medkit',
      name: 'Bayou Medkit',
      desc: 'Restores +40 Health using steeped bayou herbs and splint wood.',
      cost: { herbs: 2, wood: 1 },
      effect: { heal: 40 }
    },
    battery: {
      id: 'battery',
      name: 'Lantern Battery Cell',
      desc: 'Recharges +50% Lantern Battery for bright mist-cutting visibility.',
      cost: { cells: 2 },
      effect: { battery: 50 }
    },
    flare: {
      id: 'flare',
      name: 'Bayou Molotov / Flare',
      desc: 'Craft +1 Flare charge to ignite nearby threats and push back ambushes.',
      cost: { cells: 1, wood: 1, ammoParts: 1 },
      effect: { flares: 1 }
    },
    barricade: {
      id: 'barricade',
      name: 'Reinforced Barricade Kit',
      desc: 'Repairs +25 Cabin Integrity and braces window shutters against breaches.',
      cost: { wood: 3, ammoParts: 1 },
      effect: { cabinIntegrity: 25 }
    }
  };

  const CABIN_UPGRADES = {
    boards: {
      id: 'boards',
      name: 'Reinforced Window Boards',
      desc: 'Adds +25 max Cabin Integrity per level and reduces breach damage.',
      maxLevel: 3,
      costs: [
        { wood: 3, ammoParts: 1 },
        { wood: 5, ammoParts: 2 },
        { wood: 7, ammoParts: 3 }
      ]
    },
    traps: {
      id: 'traps',
      name: 'Perimeter Lantern Traps',
      desc: 'Auto-repels bayou stalkers near the cabin and boosts Endless defense.',
      maxLevel: 3,
      costs: [
        { cells: 2, wood: 2 },
        { cells: 3, wood: 4, ammoParts: 1 },
        { cells: 4, wood: 5, ammoParts: 2 }
      ]
    },
    stash: {
      id: 'stash',
      name: 'Bayou Supply Stash',
      desc: 'Slows lantern drain by 15% per level and improves scavenge yields.',
      maxLevel: 3,
      costs: [
        { wood: 2, herbs: 2 },
        { wood: 4, herbs: 3, cells: 1 },
        { wood: 5, herbs: 4, cells: 2 }
      ]
    }
  };

  const ENDINGS = {
    dawn_escape: {
      id: 'dawn_escape',
      title: 'Dawn Escape',
      tagline: 'The Riverboat Breaks the Fog',
      summary: 'You rallied Marcel Broussard, Leon Guidry, and Odette Baptiste, kept the cabin intact, and guided the survivors aboard the dawn riverboat out of the quarantine zone.',
      badge: 'HEROIC ESCAPE',
      accent: '#f0c45a'
    },
    bayou_reckoning: {
      id: 'bayou_reckoning',
      title: 'Bayou Reckoning',
      tagline: 'Stand Your Ground Against the Mist',
      summary: 'With fortified boards, perimeter lantern traps, and steady nerves, you turned the safe haven into a fortress and drove the bayou outbreak back into the cypress marsh.',
      badge: 'FORTRESS VICTORY',
      accent: '#e07a3c'
    },
    lost_to_mist: {
      id: 'lost_to_mist',
      title: 'Lost to the Mist',
      tagline: 'The Bayou Claims Another Lantern',
      summary: 'Your lantern sputtered out as the fog swallowed the porch steps. The parish falls silent until the next survivor sparks a match in the dark.',
      badge: 'DARK SURVIVAL',
      accent: '#8a5cf6'
    }
  };

  const LORE_NOTES = [
    { id: 'tylan_watch_log', chapter: 1, title: "Marcel's Natchez Watch Log", location: 'Natchez Streetfront', text: '03:14 AM — Fog rolled past the corner brick faster than any storm. Keep the lantern charged; the crawlers flinch when the beam hits full amber.' },
    { id: 'sylus_plaza_ledger', chapter: 2, title: "Leon's Plaza Ledger", location: 'Bayou Plaza Promenade', text: 'Three crates of dry scrap wood, two tins of bayou herbs, and four lantern cells left. Trade fair, board the windows before sundown.' },
    { id: 'jhanet_field_notes', chapter: 3, title: "Odette's Quarantine Field Notes", location: 'Riverfront Square', text: 'Steeping local bayou sage with clean dressings slows the fever. Whoever finds this — stay away from standing water after midnight.' },
    { id: 'fog_line_broadcast', chapter: 1, title: 'The Fog Line Broadcast', location: 'Emergency Radio', text: 'Parish Emergency Channel 29: All roads west of the Marina are sealed until dawn. Seek elevated wooden shelter and maintain perimeter light.' },
    { id: 'sawmill_parish_map', chapter: 2, title: 'Old Sawmill Parish Map', location: 'Sawmill District', text: 'Hand-inked route marking dry planks, generator fuel caches, and a safe shortcut back to the riverboat landing.' },
    { id: 'riverboat_manifest', chapter: 3, title: 'Riverboat Evacuation Manifest', location: 'Natchez Landing', text: 'Final boarding list reserves berths for Marcel Broussard, Leon Guidry, Odette Baptiste, and any survivor signaling with a green flare.' },
    { id: 'lantern_folklore', chapter: 4, title: 'The Bayou Lantern Folklore', location: 'Cabin Porch', text: 'Old parish hunters say the mist listens for footsteps in the dark, but brass lantern light holds the treeline back.' },
    { id: 'level29_signal', chapter: 4, title: 'Level 29 Emergency Signal', location: 'Roof Relay', text: 'Relay beacon locked on frequency 29.0 MHz — Houston HQ confirms extraction window opens at first light.' }
  ];

  const BESTIARY = [
    { id: 'bayou_crawler', name: 'Bayou Crawler', threat: 'Medium', habitat: 'Flooded Sidewalks', tip: 'Low silhouette in tall fog. Keep your lantern beam swept ahead and use quick bursts.' },
    { id: 'swamp_stalker', name: 'Swamp Stalker', threat: 'High', habitat: 'Market Alleys & Cypress Edge', tip: 'Flanks silently from the stereo left/right channels. Listen for wet footsteps and creaking wood.' },
    { id: 'mist_brute', name: 'Mist Brute', threat: 'Extreme', habitat: 'Riverfront & Endless Wave 3+', tip: 'Heavy charger that damages cabin boards. Deploy a crafted Molotov/Flare to stagger it.' },
    { id: 'cypress_wraith', name: 'Cypress Wraith', threat: 'High', habitat: 'Low-Battery Darkness', tip: 'Aggression spikes when lantern battery drops below 25%. Recharge cells immediately.' },
    { id: 'parish_husk', name: 'Parish Husk', threat: 'Low', habitat: 'Opening Block & Plaza', tip: 'Moves in packs; easy to chain into a x3–x5 Endless Survival kill streak multiplier.' },
    { id: 'bayou_alpha', name: 'Bayou Alpha (Wave Boss)', threat: 'Boss', habitat: 'Endless Wave 5 / 10 / 15', tip: 'Appears every 5 waves with a jump-scare roar. Perimeter Lantern Traps cut its charge speed.' }
  ];

  const CAST_DOSSIERS = [
    { id: 'tylan-johnson', name: 'Marcel Broussard', actor: 'Tylan Johnson', role: 'Opening Block Scout', landmark: 'Natchez Streetfront', bio: 'Sharp-eyed neighborhood lookout who tracks fog-line movement from the Natchez corner and shares scavenge routes.' },
    { id: 'sylus-zawicki', name: 'Leon Guidry', actor: 'Sylus Zawicki', role: 'Bayou Plaza Quartermaster', landmark: 'Market Promenade', bio: 'Resourceful supply runner who keeps the plaza stocked with scrap lumber, battery cells, and barricade hardware.' },
    { id: 'jhanet-wilson', name: 'Odette Baptiste', actor: 'Jhanet Wilson', role: 'Quarantine Medic', landmark: 'Riverfront Square', bio: 'Calm under pressure at the riverfront triage line; teaches survivors how to craft potent Bayou Medkits.' },
    { id: 'philip-federico', name: 'Vince Moretti', actor: 'Philip Federico', role: 'Bayou Arsenal Gun Store Cashier', landmark: 'Bayou Arsenal', bio: 'Bayou Arsenal trader who equips survivors with shotguns, ammunition, heavy weapons, and body armor.' },
    { id: 'stacy-stachovic', name: 'Clara Beaumont', actor: 'Stacy Stachovic', role: 'Flower Shop Owner', landmark: 'Bayou Blooms', bio: 'Downtown florist who sells herbal salves and health pickups and shares news about the city.' }
  ];

  const CROSS_PROMO_GAMES = [
    {
      id: 'jester-rush',
      title: 'Jester Rush',
      genre: 'Arcade Kart & Sabotage Racer',
      tagline: 'High-speed chaotic tracks, sabotage weapons, and Level 29 beats.',
      url: 'https://level29ent.com',
      badge: 'ARCADE RACER'
    },
    {
      id: 'la-familia',
      title: 'La Familia: Idle Mafia Tycoon',
      genre: '1930s Noir Empire Sim',
      tagline: 'Build your Speakeasy HQ, crack safes, and run the 1930s underworld.',
      url: 'https://level29ent.com',
      badge: 'NOIR TYCOON'
    },
    {
      id: 'godlight',
      title: 'Godlight',
      genre: 'Interactive Tiny-World Sandbox',
      tagline: 'Command sunlight, rain, and lightning to tend a living miniature world.',
      url: 'https://godlight.app',
      badge: 'LIVE NOW'
    },
    {
      id: '29th-ward',
      title: '29th Ward: Sniper vs. Thieves',
      genre: 'Tactical Action',
      tagline: 'Precision rooftop defense meets high-stakes urban heist strategy.',
      url: 'https://level29ent.com',
      badge: 'TACTICAL'
    },
    {
      id: 'last-light',
      title: 'Last Light: Bayou Survivor',
      genre: 'Atmospheric Survival',
      tagline: 'Hold the lantern line through endless waves in the deep Louisiana marsh.',
      url: 'https://level29ent.com',
      badge: 'SURVIVAL'
    },
    {
      id: 'level29-hub',
      title: 'More Level 29 Games',
      genre: 'Level 29 Games Beta Hub · Houston, TX',
      tagline: 'Play and playtest every Level 29 game, with TestFlight betas for iPhone.',
      url: 'https://level29ent.com/beta',
      badge: 'ALL GAMES'
    }
  ];

  function createDefaultState() {
    return {
      version: 1,
      inventory: {
        wood: 4,
        herbs: 3,
        cells: 3,
        ammoParts: 2,
        medkits: 1,
        flares: 1
      },
      craftedCount: 0,
      lantern: {
        on: true,
        battery: 88,
        recharges: 0
      },
      cabin: {
        integrity: 100,
        boards: 0,
        traps: 0,
        stash: 0
      },
      alliesRescued: {
        'tylan-johnson': false,
        'sylus-zawicki': false,
        'jhanet-wilson': false
      },
      choices: [],
      endingsUnlocked: [],
      lastEnding: null,
      endless: {
        unlocked: false,
        streamerPreview: false,
        active: false,
        wave: 0,
        kills: 0,
        streak: 0,
        maxStreak: 0,
        multiplier: 1,
        score: 0,
        elapsedMs: 0,
        bestWave: 0,
        bestScore: 0,
        bestTimeMs: 0
      },
      speedrun: {
        enabled: false,
        running: false,
        elapsedMs: 0,
        splits: {},
        bestMs: null
      },
      loreFound: ['tylan_watch_log'],
      bestiarySeen: ['bayou_crawler', 'parish_husk'],
      achievements: [],
      ownedCosmetics: [],
      equippedCosmetics: {
        lanternSkin: 'default',
        hudTheme: 'default',
        scorecardFrame: 'default'
      },
      settings: {
        horrorAudio: true,
        haptics: true,
        chapterIntrosSeen: []
      },
      totalKills: 0
    };
  }

  function cloneState(s) {
    return JSON.parse(JSON.stringify(s));
  }

  function mergeState(saved) {
    const def = createDefaultState();
    if (!saved || typeof saved !== 'object') return def;
    return {
      ...def,
      ...saved,
      inventory: { ...def.inventory, ...(saved.inventory || {}) },
      lantern: { ...def.lantern, ...(saved.lantern || {}) },
      cabin: { ...def.cabin, ...(saved.cabin || {}) },
      alliesRescued: { ...def.alliesRescued, ...(saved.alliesRescued || {}) },
      endless: { ...def.endless, ...(saved.endless || {}), active: false },
      speedrun: { ...def.speedrun, ...(saved.speedrun || {}), running: false },
      equippedCosmetics: { ...def.equippedCosmetics, ...(saved.equippedCosmetics || {}) },
      settings: { ...def.settings, ...(saved.settings || {}) },
      loreFound: Array.isArray(saved.loreFound) ? Array.from(new Set(saved.loreFound)) : def.loreFound,
      bestiarySeen: Array.isArray(saved.bestiarySeen) ? Array.from(new Set(saved.bestiarySeen)) : def.bestiarySeen,
      endingsUnlocked: Array.isArray(saved.endingsUnlocked) ? Array.from(new Set(saved.endingsUnlocked)) : [],
      achievements: Array.isArray(saved.achievements) ? Array.from(new Set(saved.achievements)) : [],
      ownedCosmetics: Array.isArray(saved.ownedCosmetics) ? Array.from(new Set(saved.ownedCosmetics)) : []
    };
  }

  function getMaxCabinIntegrity(state) {
    return 100 + (state.cabin.boards || 0) * 25;
  }

  function getCabinTotalLevel(state) {
    return (state.cabin.boards || 0) + (state.cabin.traps || 0) + (state.cabin.stash || 0);
  }

  function hasResources(inventory, cost) {
    for (const [k, v] of Object.entries(cost)) {
      if ((inventory[k] || 0) < v) return false;
    }
    return true;
  }

  function spendResources(inventory, cost) {
    for (const [k, v] of Object.entries(cost)) {
      inventory[k] = Math.max(0, (inventory[k] || 0) - v);
    }
  }

  function unlockAchievement(state, id) {
    if (!id || state.achievements.includes(id)) return false;
    state.achievements.push(id);
    return true;
  }

  function checkMilestoneCosmetics(state) {
    const granted = [];
    const grant = (skin) => {
      if (!state.ownedCosmetics.includes(skin)) {
        state.ownedCosmetics.push(skin);
        granted.push(skin);
      }
    };
    if (state.endingsUnlocked.length >= 1 || state.endless.bestWave >= 5) grant('skin_brass_lantern');
    if (state.craftedCount >= 10) grant('skin_nightwatch_hud');
    if (getCabinTotalLevel(state) >= 6) grant('skin_gold_scorecard_frame');
    if (state.endingsUnlocked.length >= 3) grant('badge_l29_supporter');
    return granted;
  }

  function scavenge(state, seedVal) {
    const bonus = state.cabin.stash || 0;
    const roll = Math.abs(Math.floor((seedVal !== undefined ? seedVal : Math.random()) * 1000));
    const found = {
      wood: 1 + (roll % 2) + (bonus >= 2 ? 1 : 0),
      herbs: (roll % 3 === 0 ? 2 : 1),
      cells: (roll % 2 === 0 ? 1 : 0) + (bonus >= 1 ? 1 : 0),
      ammoParts: (roll % 3 === 1 ? 2 : 1)
    };
    state.inventory.wood += found.wood;
    state.inventory.herbs += found.herbs;
    state.inventory.cells += found.cells;
    state.inventory.ammoParts += found.ammoParts;

    // Also chance to uncover an undiscovered lore note
    let discoveredLore = null;
    const unseen = LORE_NOTES.filter((n) => !state.loreFound.includes(n.id));
    if (unseen.length > 0 && (roll % 2 === 0)) {
      discoveredLore = unseen[0];
      state.loreFound.push(discoveredLore.id);
      if (state.loreFound.length >= LORE_NOTES.length) {
        unlockAchievement(state, 'lore_scholar');
      }
    }
    return { found, discoveredLore };
  }

  function craftItem(state, recipeId) {
    const recipe = CRAFT_RECIPES[recipeId];
    if (!recipe) return { ok: false, error: 'Unknown recipe' };
    if (!hasResources(state.inventory, recipe.cost)) {
      return { ok: false, error: 'Not enough scavenged materials' };
    }
    spendResources(state.inventory, recipe.cost);
    state.craftedCount = (state.craftedCount || 0) + 1;

    const result = { ok: true, recipeId, effect: { ...recipe.effect }, newlyUnlocked: [] };

    if (recipe.effect.heal) {
      state.inventory.medkits = (state.inventory.medkits || 0) + 1;
    }
    if (recipe.effect.battery) {
      state.lantern.battery = Math.min(100, (state.lantern.battery || 0) + recipe.effect.battery);
      state.lantern.recharges = (state.lantern.recharges || 0) + 1;
      if (unlockAchievement(state, 'lantern_keeper')) result.newlyUnlocked.push('lantern_keeper');
    }
    if (recipe.effect.flares) {
      state.inventory.flares = (state.inventory.flares || 0) + recipe.effect.flares;
    }
    if (recipe.effect.cabinIntegrity) {
      const maxI = getMaxCabinIntegrity(state);
      state.cabin.integrity = Math.min(maxI, (state.cabin.integrity || 0) + recipe.effect.cabinIntegrity);
    }

    if (unlockAchievement(state, 'first_craft')) result.newlyUnlocked.push('first_craft');
    checkMilestoneCosmetics(state);
    return result;
  }

  function upgradeCabin(state, upgradeId) {
    const up = CABIN_UPGRADES[upgradeId];
    if (!up) return { ok: false, error: 'Unknown cabin upgrade' };
    const cur = state.cabin[upgradeId] || 0;
    if (cur >= up.maxLevel) return { ok: false, error: 'Already at max level' };
    const cost = up.costs[cur];
    if (!hasResources(state.inventory, cost)) {
      return { ok: false, error: 'Not enough scavenged materials' };
    }
    spendResources(state.inventory, cost);
    state.cabin[upgradeId] = cur + 1;
    if (upgradeId === 'boards') {
      state.cabin.integrity = Math.min(getMaxCabinIntegrity(state), (state.cabin.integrity || 0) + 25);
    }
    const newlyUnlocked = [];
    if (getCabinTotalLevel(state) >= 5 && unlockAchievement(state, 'cabin_fortress')) {
      newlyUnlocked.push('cabin_fortress');
    }
    checkMilestoneCosmetics(state);
    return { ok: true, upgradeId, level: state.cabin[upgradeId], totalLevel: getCabinTotalLevel(state), newlyUnlocked };
  }

  function stepLantern(state, dtSeconds) {
    const dt = Math.max(0, Math.min(10, Number(dtSeconds) || 0));
    if (!state.lantern.on || state.lantern.battery <= 0) {
      if (state.lantern.battery <= 0) {
        state.lantern.battery = 0;
        state.lantern.on = false;
      }
      return {
        battery: state.lantern.battery,
        low: state.lantern.battery < 25,
        darkness: state.lantern.on ? Math.max(0.1, (100 - state.lantern.battery) / 140) : 0.72
      };
    }
    // Base drain: ~1.1% per second, reduced 15% per Cabin Stash level
    const efficiency = Math.max(0.45, 1 - (state.cabin.stash || 0) * 0.15);
    state.lantern.battery = Math.max(0, state.lantern.battery - dt * 1.1 * efficiency);
    if (state.lantern.battery <= 0) {
      state.lantern.battery = 0;
      state.lantern.on = false;
    }
    const low = state.lantern.battery < 25;
    const darkness = state.lantern.on
      ? (low ? 0.45 + (25 - state.lantern.battery) * 0.012 : 0.08 + (100 - state.lantern.battery) * 0.0025)
      : 0.72;
    return { battery: state.lantern.battery, low, darkness };
  }

  function evaluateEnding(state, forcedChoice) {
    const rescuedAll = Object.values(state.alliesRescued).every(Boolean);
    const cabinLvl = getCabinTotalLevel(state);

    let endingId = 'lost_to_mist';
    if (forcedChoice && ENDINGS[forcedChoice]) {
      endingId = forcedChoice;
    } else if (state.lantern.battery <= 0 || state.cabin.integrity <= 0) {
      endingId = 'lost_to_mist';
    } else if (rescuedAll && state.cabin.integrity >= 50) {
      endingId = 'dawn_escape';
    } else if (cabinLvl >= 4 && (state.totalKills >= 15 || state.endless.bestWave >= 5)) {
      endingId = 'bayou_reckoning';
    } else if (rescuedAll) {
      endingId = 'dawn_escape';
    } else if (cabinLvl >= 3) {
      endingId = 'bayou_reckoning';
    } else {
      endingId = 'lost_to_mist';
    }

    const newlyUnlocked = [];
    if (!state.endingsUnlocked.includes(endingId)) {
      state.endingsUnlocked.push(endingId);
    }
    state.lastEnding = endingId;
    state.endless.unlocked = true;

    const achKey = 'ending_' + endingId;
    if (unlockAchievement(state, achKey)) newlyUnlocked.push(achKey);
    if (state.endingsUnlocked.length >= 3 && unlockAchievement(state, 'all_three_endings')) {
      newlyUnlocked.push('all_three_endings');
    }
    checkMilestoneCosmetics(state);

    return {
      ending: ENDINGS[endingId],
      unlockedCount: state.endingsUnlocked.length,
      totalEndings: Object.keys(ENDINGS).length,
      newlyUnlocked
    };
  }

  function startEndlessMode(state, opts) {
    const o = opts || {};
    if (o.streamerPreview) state.endless.streamerPreview = true;
    if (!state.endless.unlocked && !state.endless.streamerPreview) {
      return { ok: false, error: 'Unlock Endless Bayou Survival by reaching any Story Ending or enabling Streamer Preview.' };
    }
    state.endless.active = true;
    state.endless.wave = 1;
    state.endless.kills = 0;
    state.endless.streak = 0;
    state.endless.maxStreak = 0;
    state.endless.multiplier = 1;
    state.endless.score = 0;
    state.endless.elapsedMs = 0;
    return { ok: true, wave: 1, waveInfo: getEndlessWaveSpec(1) };
  }

  function getEndlessWaveSpec(wave) {
    const w = Math.max(1, Math.floor(wave || 1));
    const isBoss = w % 5 === 0;
    const enemies = 5 + w * 3;
    const creatures = ['parish_husk', 'bayou_crawler'];
    if (w >= 2) creatures.push('swamp_stalker');
    if (w >= 3) creatures.push('mist_brute');
    if (w >= 4) creatures.push('cypress_wraith');
    if (isBoss) creatures.push('bayou_alpha');
    return {
      wave: w,
      isBoss,
      enemies,
      creatures,
      label: isBoss ? 'BOSS WAVE ' + w + ' · BAYOU ALPHA' : 'WAVE ' + w + ' · MIST SURGE'
    };
  }

  function recordEndlessKill(state, count) {
    if (!state.endless.active) return { ok: false };
    const n = Math.max(1, Math.floor(count || 1));
    state.endless.kills += n;
    state.totalKills = (state.totalKills || 0) + n;
    state.endless.streak += n;
    if (state.endless.streak > state.endless.maxStreak) {
      state.endless.maxStreak = state.endless.streak;
    }
    const mult = state.endless.streak >= 20 ? 5 : state.endless.streak >= 10 ? 3 : state.endless.streak >= 5 ? 2 : 1;
    state.endless.multiplier = mult;
    state.endless.score += n * 100 * mult;

    // Advance wave every (5 + wave * 3) cumulative kills
    let advanced = false;
    const threshold = state.endless.wave * 6 + state.endless.wave * state.endless.wave;
    if (state.endless.kills >= threshold) {
      state.endless.wave += 1;
      advanced = true;
      const spec = getEndlessWaveSpec(state.endless.wave);
      for (const c of spec.creatures) {
        if (!state.bestiarySeen.includes(c)) state.bestiarySeen.push(c);
      }
    }

    if (state.endless.wave > state.endless.bestWave) state.endless.bestWave = state.endless.wave;
    if (state.endless.score > state.endless.bestScore) state.endless.bestScore = state.endless.score;

    const newlyUnlocked = [];
    if (state.endless.wave >= 5 && unlockAchievement(state, 'endless_wave_5')) newlyUnlocked.push('endless_wave_5');
    if (state.endless.wave >= 10 && unlockAchievement(state, 'endless_wave_10')) newlyUnlocked.push('endless_wave_10');
    checkMilestoneCosmetics(state);

    return {
      ok: true,
      wave: state.endless.wave,
      advanced,
      isBossWave: state.endless.wave % 5 === 0,
      kills: state.endless.kills,
      streak: state.endless.streak,
      multiplier: mult,
      score: state.endless.score,
      newlyUnlocked
    };
  }

  function stepEndlessTimer(state, dtMs) {
    if (!state.endless.active) return state.endless.elapsedMs;
    state.endless.elapsedMs += Math.max(0, Number(dtMs) || 0);
    if (state.endless.elapsedMs > state.endless.bestTimeMs) {
      state.endless.bestTimeMs = state.endless.elapsedMs;
    }
    return state.endless.elapsedMs;
  }

  function formatDurationMs(ms) {
    const clamped = Math.max(0, Math.floor(Number(ms) || 0));
    const totalSec = Math.floor(clamped / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const centis = Math.floor((clamped % 1000) / 10);
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0') + '.' + String(centis).padStart(2, '0');
  }

  function recordSpeedrunSplit(state, chapterId) {
    if (!state.speedrun.running) return null;
    state.speedrun.splits[chapterId] = state.speedrun.elapsedMs;
    if (chapterId === 'ch4') {
      if (state.speedrun.bestMs === null || state.speedrun.elapsedMs < state.speedrun.bestMs) {
        state.speedrun.bestMs = state.speedrun.elapsedMs;
      }
    }
    return state.speedrun.splits[chapterId];
  }

  function getJournalCompletion(state) {
    const loreTotal = LORE_NOTES.length;
    const bestiaryTotal = BESTIARY.length;
    const castTotal = CAST_DOSSIERS.length;
    const found = state.loreFound.length + state.bestiarySeen.length + castTotal;
    const total = loreTotal + bestiaryTotal + castTotal;
    return {
      loreFound: state.loreFound.length,
      loreTotal,
      bestiarySeen: state.bestiarySeen.length,
      bestiaryTotal,
      castCount: castTotal,
      percent: Math.min(100, Math.round((found / total) * 100))
    };
  }

  const api = {
    STORAGE_KEY,
    CHAPTER_INTROS,
    CRAFT_RECIPES,
    CABIN_UPGRADES,
    ENDINGS,
    LORE_NOTES,
    BESTIARY,
    CAST_DOSSIERS,
    CROSS_PROMO_GAMES,
    createDefaultState,
    cloneState,
    mergeState,
    getMaxCabinIntegrity,
    getCabinTotalLevel,
    hasResources,
    scavenge,
    craftItem,
    upgradeCabin,
    stepLantern,
    evaluateEnding,
    startEndlessMode,
    getEndlessWaveSpec,
    recordEndlessKill,
    stepEndlessTimer,
    formatDurationMs,
    recordSpeedrunSplit,
    getJournalCompletion,
    unlockAchievement,
    checkMilestoneCosmetics
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.level29Phase3Core = api;
  }
})();
