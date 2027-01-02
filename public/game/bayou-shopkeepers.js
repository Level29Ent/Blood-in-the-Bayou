'use strict';
(function () {
  const SHOPKEEPERS = {
    'philip-federico': {
      id: 'philip-federico',
      name: 'Vince Moretti',
      actor: 'Philip Federico',
      characterPrefix: 'vince_moretti',
      role: 'Bayou Arsenal Gun Store Cashier',
      landmark: 'Bayou Arsenal',
      prefix: 'philip_federico',
      voice: {
        greet: 'Welcome to Bayou Arsenal. I am Vince. Tell me what you are up against, and I will get you properly equipped.',
        pitch_shotgun: 'For a crowd up close, take this shotgun. Nine pellets in every shot will clear you some room Downtown.',
        pitch_heavy: 'Need heavier gear? I have Armor-Piercing Rounds, Molotovs, and an RPG for the big ones. Add Body Armor before you head out.',
        idle: 'Take your time and look over the counter. Good gear is worth choosing carefully.',
        purchase: 'Good choice. That is yours now. Use it well out there.',
        no_cash: 'You are a little short for that one. Finish a job around Downtown and come see me again.',
        survival_tip: 'Keep some shells in reserve, and check your armor before leaving for the Marina or Steamboat Dock. If you are hurt, Bayou Community Hospital can help.',
        parting: 'Stay sharp out there. Bayou Arsenal will be here when you need to restock.'
      }
    },
    'stacy-stachovic': {
      id: 'stacy-stachovic',
      name: 'Clara Beaumont',
      actor: 'Stacy Stachovic',
      characterPrefix: 'clara_beaumont',
      role: 'Flower Shop Owner',
      landmark: 'Bayou Blooms',
      prefix: 'stacy_stachovic',
      voice: {
        first_greet: 'Hello, welcome in! I am Clara. Come on in and enjoy a little color among the flowers.',
        repeat_greet: 'Good to see you again! What can I get for you today?',
        shop_pitch: 'I make herbal salves from the plants I grow here. I also have health pickups and first-aid kits if you need to patch yourself up.',
        local_intel: 'Bayou Community Hospital is a good place to recover. Folks at the Marina and Steamboat Dock share news from Golden Hills, and Vince at Bayou Arsenal can supply you before you head toward BoomCity Casino.',
        purchase: 'There you go. Keep that close, and take good care of yourself.',
        no_cash: 'I am sorry, that is not quite enough. Rest up at the Primary Safehouse and come back when you can.',
        idle: 'Even on a hard day, a few fresh flowers can make Downtown feel like home.',
        parting: 'Take care of yourself. Come back anytime you need a little healing.'
      }
    }
  };

  function slotsFor(id) {
    const npc = SHOPKEEPERS[id];
    if (!npc) return {};
    const out = {};
    for (const [slot, text] of Object.entries(npc.voice)) {
      const base = 'business-vo/' + npc.prefix + '_' + slot;
      const alt = 'business-vo/' + (npc.characterPrefix || npc.prefix) + '_' + slot;
      out[slot] = { slot, text, mp3: base + '.mp3', wav: base + '.wav', altMp3: alt + '.mp3', altWav: alt + '.wav' };
    }
    return out;
  }

  function catalog(id) {
    if (id === 'philip-federico') {
      const weapons = [
        ['shotgun', '9-pellet Shotgun', 'Nine-pellet spread. Clears a crowd at close range.', 'pitch_shotgun'],
        ['molotov', 'Molotovs', 'Throw a pool of fire that burns for five seconds.', 'pitch_heavy'],
        ['rpg', 'RPG', 'Rocket launcher with a blast radius for bosses and vehicles.', 'pitch_heavy']
      ].map(([wid, label, desc, pitch]) => {
        const w = WEAPONS[wid], owned = hasW(wid);
        return {
          id: wid, label, desc, pitch,
          price: owned ? w.ammoPrice : w.price,
          action: owned ? 'Buy +' + w.pack + ' ammo' : 'Buy',
          unavailable: '',
          apply() { if (hasW(wid)) giveW(wid, w.pack); else { giveW(wid); selectW(wid); } }
        };
      });
      const ap = RB_UPG.find(u => u.id === 'ap');
      const level = ap.lvl() || 0;
      weapons.splice(1, 0, {
        id: 'ap', label: 'Armor-Piercing Rounds', desc: ap.desc + ' Level ' + level + '/' + ap.max + '.',
        pitch: 'pitch_heavy', price: rbPrice(ap), action: 'Buy',
        unavailable: level >= ap.max ? 'Fully upgraded' : '',
        apply() { ap.buy(); }
      });
      const maxArmor = 50 + (up.armor || 0) * 25;
      weapons.push({
        id: 'armor', label: 'Body Armor', desc: 'Refill armor to full.', pitch: 'pitch_heavy',
        price: 400, action: 'Buy',
        unavailable: (player.armor || 0) >= maxArmor ? 'Armor full' : '',
        apply() { player.armor = maxArmor; }
      });
      return weapons;
    }
    if (id === 'stacy-stachovic') {
      const full = player.hp >= player.maxHp ? 'Health full' : '';
      return [
        { id: 'salve', label: 'Herbal Salve', desc: 'Restores 40 health.', pitch: 'shop_pitch', price: 100, action: 'Buy & use', unavailable: full,
          apply() { player.hp = Math.min(player.maxHp, player.hp + 40); } },
        { id: 'strong_salve', label: 'Concentrated Herbal Salve', desc: 'Restores 75 health.', pitch: 'shop_pitch', price: 180, action: 'Buy & use', unavailable: full,
          apply() { player.hp = Math.min(player.maxHp, player.hp + 75); } },
        { id: 'health_pickup', label: 'Health Pickup', desc: 'Places a health pickup beside you. Collect it to restore 35 health.', pitch: 'shop_pitch', price: 80, action: 'Buy',
          unavailable: typeof pickups === 'undefined' || !Array.isArray(pickups) ? 'Unavailable' :
            pickups.some(k => k.shopkeeperPickup && !k.got) ? 'Collect your pickup first' : '',
          apply() { pickups.push({ kind: 'health', x: player.x, y: player.y, t: 0, shopkeeperPickup: true }); } },
        { id: 'health', label: 'First-aid Kit', desc: 'Restores all health.', pitch: 'shop_pitch', price: 250, action: 'Buy & use', unavailable: full,
          apply() { player.hp = player.maxHp; } }
      ];
    }
    return [];
  }

  const core = { SHOPKEEPERS, slotsFor, catalog };
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // Recorded human voice files present when the game bundle was built.
  // VOICE_FILES_BEGIN
  const installedVoiceFiles = [];
  // VOICE_FILES_END
  const recordings = new Map();
  for (const file of installedVoiceFiles) recordings.set(file, file);
  const overrides = new Map();

  let active = null, mode = null, generation = 0, currentAudio = null;
  let lastLine = null, lastInteraction = 0, idleShown = false;
  let placedWorld = null;
  const visits = new Set();
  const ambient = new Map();

  const style = document.createElement('style');
  style.textContent = [
    '#bayouShopPrompt{position:fixed;left:50%;bottom:22%;transform:translateX(-50%);z-index:120;display:none;padding:12px 18px;border:1px solid #c9a66b;border-radius:6px;background:#30251bf2;color:#fff4dc;font:700 15px Georgia,serif;cursor:pointer;max-width:calc(100vw - 24px);box-shadow:0 4px 16px #0008}',
    '#bayouShopOverlay{position:fixed;inset:0;z-index:13000;display:none;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;background:#100d0bb8}',
    '#bayouShopOverlay .bs-panel{width:min(620px,100%);max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);overflow:auto;box-sizing:border-box;padding:20px;background:#29231c;color:#f5ead4;border:2px solid #a98550;border-radius:8px;box-shadow:0 18px 60px #000b;font:15px/1.45 Georgia,serif}',
    '#bayouShopOverlay.bs-flowers .bs-panel{background:#263027;border-color:#a6a477}',
    '#bayouShopOverlay h2{margin:2px 0 0;font:700 28px/1.15 Georgia,serif;color:#fff2d5}',
    '#bayouShopOverlay h3{margin:16px 0 8px;font:700 13px Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#e0c18c}',
    '#bayouShopOverlay .bs-role{font:700 12px Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#d9b97f}',
    '#bayouShopOverlay .bs-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}',
    '#bayouShopOverlay .bs-cash{white-space:nowrap;color:#f1d79e;font-weight:bold}',
    '#bayouShopOverlay .bs-dialogue{margin:16px 0 10px;padding:12px 14px;background:#17140f;border-left:3px solid #c5a36a;min-height:44px}',
    '#bayouShopOverlay .bs-actions{display:flex;flex-wrap:wrap;gap:7px}',
    '#bayouShopOverlay button{border:1px solid #8e7650;border-radius:4px;background:#44382a;color:#fff3dc;padding:9px 11px;font:600 13px/1.25 Arial,sans-serif;cursor:pointer}',
    '#bayouShopOverlay button:hover:not(:disabled),#bayouShopOverlay button:focus-visible{background:#5d4b34;outline:1px solid #e4c891}',
    '#bayouShopOverlay button.bs-poor{border-color:#6e5b43;color:#d8c7aa}',
    '#bayouShopOverlay button:disabled{opacity:.5;cursor:default}',
    '#bayouShopOverlay .bs-item{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:1px solid #ffffff20}',
    '#bayouShopOverlay .bs-item b{display:block;font-size:16px}',
    '#bayouShopOverlay .bs-item span{display:block;color:#d5c8b2;font:13px/1.35 Arial,sans-serif;margin-top:3px}',
    '#bayouShopOverlay .bs-item button{flex:0 0 auto;max-width:44%}',
    '#bayouShopOverlay .bs-note{min-height:18px;margin:10px 0 0;color:#e6d2aa;font:13px/1.4 Arial,sans-serif}',
    '#bayouShopOverlay .bs-footer{display:flex;justify-content:flex-end;margin-top:16px}',
    '#bayouShopCaption{position:fixed;left:50%;bottom:30%;transform:translateX(-50%);z-index:119;display:none;width:min(560px,calc(100vw - 32px));box-sizing:border-box;padding:10px 14px;background:#211b15ed;color:#fff3dc;border-left:3px solid #c5a36a;font:14px/1.4 Georgia,serif;pointer-events:none}',
    '#bayouCastCreditsButton{margin:8px;padding:10px 14px;border:1px solid #a98550;border-radius:4px;background:#29231c;color:#f5ead4;font:600 13px Arial,sans-serif;cursor:pointer}',
    '@media(max-width:480px){#bayouShopOverlay .bs-panel{padding:14px}#bayouShopOverlay h2{font-size:23px}#bayouShopOverlay .bs-item{gap:8px}}'
  ].join('\n');
  document.head.appendChild(style);

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function button(text, fn, cls) {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  const prompt = el('button'); prompt.id = 'bayouShopPrompt'; prompt.type = 'button';
  const overlay = el('div'); overlay.id = 'bayouShopOverlay';
  const panel = el('section', 'bs-panel');
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', 'Bayou shopkeeper');
  overlay.appendChild(panel);
  const caption = el('div'); caption.id = 'bayouShopCaption'; caption.setAttribute('role', 'status');
  document.body.append(prompt, overlay, caption);
  for (const node of [prompt, overlay]) {
    for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'wheel']) {
      node.addEventListener(ev, e => e.stopPropagation());
    }
  }

  let dialogueEl = null, itemsEl = null, cashEl = null, noteEl = null, captionTimer = 0;

  function npcs() {
    return window.level29CastNpcs ? window.level29CastNpcs._raw().filter(n => SHOPKEEPERS[n.id]) : [];
  }
  function findNpc(id) { return npcs().find(n => n.id === id) || null; }
  function distance(n) {
    return n && typeof player !== 'undefined' && player ? Math.hypot(player.x - n.holder.position.x, player.y - n.holder.position.z) : Infinity;
  }
  function canInteract() {
    return typeof state !== 'undefined' && state === 'play' && typeof player !== 'undefined' && player &&
      !player.dead && !player.car && (typeof mpRole === 'undefined' || mpRole !== 'client') &&
      !window.level29CityStories?.cutscene;
  }
  function nearest() {
    if (!canInteract()) return null;
    let best = null, d = 48;
    for (const n of npcs()) {
      if (!n.holder.visible) continue;
      const nd = distance(n);
      if (nd < d) { best = n; d = nd; }
    }
    return best;
  }

  function walkable(x, z) {
    try {
      if (typeof blockedCircle === 'function' && blockedCircle(x, z, 8)) return false;
      if (typeof solidAt === 'function' && solidAt(x, z)) return false;
      if (typeof tileAt === 'function') {
        const t = tileAt(x, z);
        if ((typeof T_WATER !== 'undefined' && t === T_WATER) || (typeof T_BLD !== 'undefined' && t === T_BLD)) return false;
      }
      return true;
    } catch (_) { return false; }
  }
  function outsideAutoShop(x, z) {
    return !(typeof world !== 'undefined' && world && world.shops || []).some(s => Math.hypot(s.x - x, s.y - z) < 56);
  }
  function findSpot(cx, cz, avoid) {
    let fallback = null;
    for (let r = 0; r <= 480; r += 16) {
      const steps = r === 0 ? 1 : Math.ceil(2 * Math.PI * r / 16);
      for (let i = 0; i < steps; i++) {
        const a = i / steps * Math.PI * 2;
        const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        if (!walkable(x, z) || !outsideAutoShop(x, z)) continue;
        if (avoid && Math.hypot(avoid.x - x, avoid.z - z) < 80) continue;
        // Leave room in front of the shopkeeper for the player.
        if (![[0, 24], [0, -24], [24, 0], [-24, 0]].some(([dx, dz]) => walkable(x + dx, z + dz) && outsideAutoShop(x + dx, z + dz))) continue;
        if (typeof tileAt !== 'function' || typeof T_WALK === 'undefined' || tileAt(x, z) === T_WALK) return { x, z };
        if (!fallback) fallback = { x, z };
      }
      if (fallback && r >= 64) return fallback;
    }
    return fallback || { x: cx, z: cz };
  }
  let placementCache = null, placementWorld = null;
  function position(id) {
    if (typeof world === 'undefined' || !world || typeof city === 'undefined' || !city) return null;
    if (placementWorld !== world || !placementCache) {
      const shop = world.shops && world.shops[0];
      const safe = city.safe && (city.safe.front || city.safe);
      const base = shop || safe || { x: player ? player.x : 0, y: player ? player.y : 0 };
      const p = findSpot(base.x + 64, base.y + 48, null);
      const hospital = (city.venues || []).find(v => /BAYOU COMMUNITY HOSPITAL/i.test(v.name || '') && Number.isFinite(v.doorX) && Number.isFinite(v.doorY));
      const sBase = hospital ? { x: hospital.doorX, y: hospital.doorY + 48 } : { x: base.x - 112, y: base.y + 48 };
      const s = findSpot(sBase.x, sBase.y, p);
      placementCache = { 'philip-federico': p, 'stacy-stachovic': s };
      placementWorld = world;
    }
    return placementCache[id] || null;
  }
  function ground(x, z) {
    try {
      if (typeof city !== 'undefined' && city && typeof city.heightAt === 'function') return city.heightAt(x, z) || 0;
    } catch (_) {}
    return 0;
  }

  function decorate(n) {
    if (n.decor || typeof THREE === 'undefined') return;
    const g = new THREE.Group();
    g.name = 'Shopkeeper display · ' + n.name;
    g.userData.noCull = true;
    g.userData.noBatch = true;
    const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: .88 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x3d2b1e, roughness: .9 });
    function box(w, h, d, x, y, z, mat) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.receiveShadow = true; m.userData.noBatch = true; g.add(m); return m;
    }
    // Place the display to the side, keeping the character fully visible.
    let side = 1;
    if (!walkable(n.homeX + 20, n.homeZ) && walkable(n.homeX - 20, n.homeZ)) side = -1;
    const ox = side * 19;
    if (n.id === 'stacy-stachovic') {
      box(15, 2, 9, ox, 8, 0, wood);
      for (const dx of [-6, 6]) for (const dz of [-3, 3]) box(1.5, 8, 1.5, ox + dx, 4, dz, dark);
      const colors = [0xb85d62, 0xe0c27b, 0xe8dfc8, 0x9b6f91, 0xc98248];
      const leaf = new THREE.MeshStandardMaterial({ color: 0x42613a, roughness: .9 });
      const pot = new THREE.MeshStandardMaterial({ color: 0x8c5b40, roughness: .95 });
      for (let i = 0; i < 5; i++) {
        const x = ox - 5.5 + i * 2.75, z = (i % 2 ? 1.5 : -1.5);
        const p = new THREE.Mesh(new THREE.CylinderGeometry(1.25, .9, 2.5, 8), pot);
        p.position.set(x, 10.2, z); g.add(p);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 4, 5), leaf);
        stem.position.set(x, 13, z); g.add(stem);
        const f = new THREE.Mesh(new THREE.SphereGeometry(1.15, 8, 6), new THREE.MeshStandardMaterial({ color: colors[i], roughness: .8 }));
        f.scale.y = .65; f.position.set(x, 15.2, z); g.add(f);
      }
    } else {
      box(14, 9, 9, ox, 4.5, 0, wood);
      box(15, 1.2, 10, ox, 9.3, 0, dark);
      const metal = new THREE.MeshStandardMaterial({ color: 0x4d5145, roughness: .65, metalness: .35 });
      box(8, 3.5, 5, ox - 1, 11.6, 0, metal);
      box(6, 2.5, 4.5, ox + 1, 14.6, 0, dark);
    }
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128;
    const c = canvas.getContext('2d');
    c.fillStyle = n.id === 'stacy-stachovic' ? '#293d2c' : '#30251b'; c.fillRect(0, 0, 512, 128);
    c.strokeStyle = '#c6a56d'; c.lineWidth = 5; c.strokeRect(4, 4, 504, 120);
    c.fillStyle = '#f5e7c8'; c.textAlign = 'center'; c.font = 'bold 43px Georgia, serif';
    c.fillText(n.id === 'stacy-stachovic' ? 'BAYOU BLOOMS' : 'BAYOU ARSENAL', 256, 57, 460);
    c.font = '28px Georgia, serif'; c.fillText(n.name, 256, 99);
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(23, 5.75), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    sign.position.set(ox, 23, 0); g.add(sign);
    box(1.2, 20, 1.2, ox, 10, -1.5, dark);
    g.traverse(o => { o.userData.noBatch = true; });
    g.position.set(n.homeX, ground(n.homeX, n.homeZ), n.homeZ);
    n.holder.parent.add(g);
    n.decor = g;
  }

  function relocate() {
    if (typeof world === 'undefined' || !world) return;
    const changed = placedWorld !== world;
    for (const n of npcs()) {
      if (!changed && n.placed) continue;
      const p = position(n.id); if (!p) continue;
      n.homeX = p.x; n.homeZ = p.z;
      n.holder.position.set(p.x, ground(p.x, p.z), p.z);
      n.placed = true;
      if (n.decor) { if (n.decor.parent) n.decor.parent.remove(n.decor); n.decor = null; }
      decorate(n);
    }
    if (changed && active) finish(false);
    placedWorld = world;
  }

  function stopAudio() {
    generation++;
    if (currentAudio) {
      try { currentAudio.pause(); } catch (_) {}
      currentAudio = null;
    }
  }
  // Documented actor-slug filenames first, then fictional character-slug fallbacks.
  function recordingCandidates(s) {
    return [s.mp3, s.wav, s.altMp3, s.altWav].filter((f, i, all) => f && all.indexOf(f) === i);
  }
  function resolveRecording(id, slot) {
    const s = slotsFor(id)[slot];
    if (!s) return null;
    const key = id + ':' + slot;
    if (overrides.has(key)) return overrides.get(key);
    for (const f of recordingCandidates(s)) if (recordings.has(f)) return f;
    return null;
  }
  function soundAllowed() {
    return (typeof soundMode === 'undefined' || soundMode !== 2) && !document.hidden;
  }
  const recorded = window.level29RecordedAudio && window.level29RecordedAudio.createFactory({
    unlock() { try { if (typeof ensureAudio === 'function') ensureAudio(); } catch (_) {} },
    context: () => typeof actx !== 'undefined' ? actx : null,
    destination: () => typeof sfxBus !== 'undefined' ? sfxBus : null,
    fetch: resource => fetch(resource)
  });

  function say(id, slot) {
    const npc = SHOPKEEPERS[id], s = slotsFor(id)[slot];
    if (!npc || !s) return false;
    stopAudio();
    const mine = generation;
    const text = npc.name + ': ' + s.text;
    const src = resolveRecording(id, slot);
    lastLine = { id, slot, text: s.text, audio: false };
    if (active && active.id === id && dialogueEl) dialogueEl.textContent = text;
    else {
      caption.textContent = text; caption.style.display = 'block';
      clearTimeout(captionTimer);
      captionTimer = setTimeout(() => { caption.style.display = 'none'; }, 5500);
    }
    if (!src || !soundAllowed()) return true;

    const candidates = overrides.has(id + ':' + slot) ? [src] :
      recordingCandidates(s).filter(f => recordings.has(f));
    function attempt(i) {
      if (mine !== generation || i >= candidates.length || !soundAllowed()) return;
      let a;
      try {
        a = recorded ? recorded.audio() : new Audio();
        currentAudio = a;
        a.volume = .85;
        a.src = candidates[i];
        let failed = false;
        const fail = () => {
          if (failed || mine !== generation) return;
          failed = true;
          try { a.pause(); } catch (_) {}
          if (currentAudio === a) currentAudio = null;
          if (lastLine) lastLine.audio = false;
          attempt(i + 1);
        };
        a.addEventListener('error', fail);
        a.addEventListener('playing', () => { if (mine === generation && lastLine) lastLine.audio = true; });
        a.addEventListener('ended', () => { if (mine === generation && currentAudio === a) currentAudio = null; });
        const p = a.play();
        if (p && p.catch) p.catch(fail);
      } catch (_) { attempt(i + 1); }
    }
    try { if (typeof rbStopVoice === 'function') rbStopVoice(); } catch (_) {}
    try { if (window.level29FeliciaVoice) window.level29FeliciaVoice.stop(); } catch (_) {}
    attempt(0);
    return true;
  }

  function registerRecording(id, slot, url) {
    if (!slotsFor(id)[slot]) throw new Error('Unknown voice slot');
    if (url) overrides.set(id + ':' + slot, String(url));
    else overrides.delete(id + ':' + slot);
  }

  function clearInput() {
    if (typeof keys !== 'undefined') for (const k in keys) keys[k] = false;
    if (typeof mouse !== 'undefined') mouse.down = false;
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (_) {}
  }

  function renderItems() {
    if (!active) return;
    cashEl.textContent = '$' + Math.floor(cash).toLocaleString('en-US');
    itemsEl.replaceChildren();
    for (const it of catalog(active.id)) {
      const row = el('div', 'bs-item');
      const info = el('div');
      const title = el('b', '', it.label);
      info.append(title, el('span', '', it.desc));
      const b = button(it.unavailable || (it.action + ' · $' + it.price.toLocaleString('en-US')), () => buy(it.id),
        cash < it.price ? 'bs-poor' : '');
      b.dataset.item = it.id;
      b.disabled = !!it.unavailable;
      row.append(info, b); itemsEl.appendChild(row);
    }
  }

  function buy(itemId) {
    if (!active || mode !== 'shop' || !player || player.dead) return { ok: false, reason: 'closed' };
    const id = active.id;
    const it = catalog(id).find(i => i.id === itemId);
    if (!it) return { ok: false, reason: 'unknown' };
    lastInteraction = performance.now();
    if (it.unavailable) { noteEl.textContent = it.unavailable + '. No charge.'; return { ok: false, reason: 'unavailable' }; }
    if (cash < it.price) {
      say(id, 'no_cash');
      noteEl.textContent = 'Not enough cash. No purchase was made.';
      return { ok: false, reason: 'no_cash' };
    }
    cash -= it.price;
    it.apply();
    try { if (typeof sfx === 'function') sfx('cash'); } catch (_) {}
    try { if (window.level29Save) window.level29Save.save(); } catch (_) {}
    say(id, 'purchase');
    noteEl.textContent = 'Purchased: ' + it.label + '.';
    renderItems();
    return { ok: true, item: itemId, price: it.price };
  }

  function showPanel() {
    overlay.style.display = 'flex';
    prompt.style.display = 'none';
    caption.style.display = 'none';
    clearInput();
    state = 'shop';
  }

  function open(id, fromArsenal) {
    const n = findNpc(id);
    if (!n || active) return false;
    if (!fromArsenal && (!canInteract() || distance(n) >= 48)) return false;
    if (fromArsenal && (state !== 'shop' || id !== 'philip-federico' || !player || player.dead || player.car)) return false;
    active = n; mode = 'shop'; idleShown = false; lastInteraction = performance.now();
    overlay.className = id === 'stacy-stachovic' ? 'bs-flowers' : '';
    panel.replaceChildren();
    const def = SHOPKEEPERS[id];
    panel.setAttribute('aria-label', def.name + ' — ' + def.role);
    const head = el('div', 'bs-head'), titles = el('div');
    titles.append(el('div', 'bs-role', def.role + ' · ' + def.landmark), el('h2', '', def.name));
    cashEl = el('div', 'bs-cash');
    head.append(titles, cashEl);
    dialogueEl = el('div', 'bs-dialogue'); dialogueEl.setAttribute('aria-live', 'polite');
    const actions = el('div', 'bs-actions');
    const talk = (label, slot) => actions.appendChild(button(label, () => {
      lastInteraction = performance.now(); say(id, slot);
    }));
    if (id === 'philip-federico') {
      talk('Recommend a shotgun', 'pitch_shotgun');
      talk('Show me heavy gear', 'pitch_heavy');
      talk('Survival tip', 'survival_tip');
    } else {
      talk('About your remedies', 'shop_pitch');
      talk('Local news', 'local_intel');
    }
    itemsEl = el('div');
    noteEl = el('div', 'bs-note'); noteEl.setAttribute('role', 'status');
    const footer = el('div', 'bs-footer');
    footer.appendChild(button('Goodbye · Esc', () => close()));
    panel.append(head, dialogueEl, actions, el('h3', '', id === 'philip-federico' ? 'Weapons, ammunition & protection' : 'Herbal remedies & health supplies'), itemsEl, noteEl, footer);
    showPanel();
    renderItems();
    const greeting = id === 'philip-federico' ? 'greet' : visits.has(id) ? 'repeat_greet' : 'first_greet';
    visits.add(id);
    say(id, greeting);
    footer.firstChild.focus({ preventScroll: true });
    return true;
  }

  function finish(withParting) {
    if (!mode) return;
    const previous = active;
    active = null;
    const was = mode;
    mode = null;
    overlay.style.display = 'none';
    panel.replaceChildren();
    dialogueEl = itemsEl = cashEl = noteEl = null;
    stopAudio();
    if (state === 'shop') state = 'play';
    if (typeof shopCd !== 'undefined') shopCd = 120;
    clearInput();
    if (withParting && previous && was === 'shop') say(previous.id, 'parting');
  }
  function close() { finish(true); }

  // Real performers who are not part of the Phase 3 cast dossiers; credited here only.
  const CAST_CREDITS = [
    { id: 'bonnie', name: 'Bonnie De Vette', role: 'Slab Motors Owner', landmark: 'Slab Motors', actor: 'Bonnie De Vette' }
  ];

  function openCredits() {
    if (mode) return false;
    const previousState = typeof state !== 'undefined' ? state : 'menu';
    if (!['menu', 'play', 'pause'].includes(previousState)) return false;
    mode = 'credits';
    overlay.className = '';
    panel.replaceChildren();
    panel.setAttribute('aria-label', 'Cast and credits');
    panel.append(el('div', 'bs-role', 'Blood in the Bayou · Level 29 ENT'), el('h2', '', 'Cast & Credits'));
    const cast = (window.level29Phase3Core && window.level29Phase3Core.CAST_DOSSIERS) || [];
    for (const c of cast) {
      const row = el('div', 'bs-item'), info = el('div');
      info.append(el('b', '', c.name), el('span', '', c.role + ' · ' + c.landmark));
      if (c.actor) info.appendChild(el('span', 'bs-credit', (c.actor.toUpperCase() === c.name.toUpperCase() ? c.actor.toUpperCase() + ' AS HERSELF' : c.actor.toUpperCase() + ' AS ' + c.name.toUpperCase())));
      row.appendChild(info);
      const n = findNpc(c.id);
      if (n && previousState === 'play' && player) {
        const meters = Math.round(distance(n) / 10);
        info.appendChild(el('span', '', meters + ' m away · marked on the map'));
      }
      panel.appendChild(row);
    }
    for (const c of CAST_CREDITS) {
      const row = el('div', 'bs-item'), info = el('div');
      info.append(el('b', '', c.name), el('span', '', c.role + ' · ' + c.landmark), el('span', 'bs-credit', (c.actor.toUpperCase() === c.name.toUpperCase() ? c.actor.toUpperCase() + ' AS HERSELF' : c.actor.toUpperCase() + ' AS ' + c.name.toUpperCase())));
      row.appendChild(info);
      panel.appendChild(row);
    }
    const footer = el('div', 'bs-footer');
    const done = button('Close · Esc', () => closeCredits(previousState));
    footer.appendChild(done); panel.appendChild(footer);
    overlay.style.display = 'flex'; prompt.style.display = 'none';
    clearInput();
    if (previousState === 'play') state = 'shop';
    creditsPrevious = previousState;
    done.focus({ preventScroll: true });
    return true;
  }
  let creditsPrevious = 'menu';
  function closeCredits() {
    if (mode !== 'credits') return;
    mode = null; overlay.style.display = 'none'; panel.replaceChildren();
    if (creditsPrevious === 'play' && state === 'shop') state = 'play';
    clearInput();
  }

  prompt.addEventListener('click', () => { const n = nearest(); if (n) open(n.id); });

  addEventListener('keydown', e => {
    const k = (e.key || '').toLowerCase();
    if (mode) {
      if (k === 'escape' || (k === 'y' && !e.repeat && mode === 'shop')) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (mode === 'credits') closeCredits(); else close();
        return;
      }
      if (k === 'tab') {
        const focusable = [...panel.querySelectorAll('button:not(:disabled)')];
        if (focusable.length) {
          const i = focusable.indexOf(document.activeElement);
          const next = e.shiftKey ? (i <= 0 ? focusable.length - 1 : i - 1) : (i + 1) % focusable.length;
          focusable[next].focus();
        }
        e.preventDefault(); e.stopImmediatePropagation(); return;
      }
      // Allow keyboard activation of focused buttons without passing input to the game.
      e.stopImmediatePropagation();
      return;
    }
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) return;
    if (k === 'y' && !e.repeat) {
      const n = nearest();
      if (n) { e.preventDefault(); e.stopImmediatePropagation(); open(n.id); }
    }
  }, true);

  // The existing Bayou Arsenal counter also offers a direct conversation with Vince Moretti.
  if (typeof openShop === 'function') {
    const baseOpenShop = openShop;
    openShop = function () {
      const result = baseOpenShop.apply(this, arguments);
      if (findNpc('philip-federico') && typeof shopEl !== 'undefined') {
        const box = shopEl.querySelector('.sbox');
        if (box && !box.querySelector('[data-philip-talk]')) {
          const b = button('TALK TO VINCE MORETTI', () => {
            if (open('philip-federico', true)) shopEl.style.display = 'none';
          });
          b.dataset.philipTalk = '1';
          b.style.cssText = 'width:100%;margin-top:10px;padding:10px;';
          box.appendChild(b);
        }
      }
      return result;
    };
  }

  if (typeof closeShop === 'function') {
    const baseCloseShop = closeShop;
    closeShop = function () {
      if (mode === 'shop') { close(); return; }
      if (mode === 'credits') { closeCredits(); return; }
      return baseCloseShop.apply(this, arguments);
    };
  }

  if (typeof extraBlips === 'function') {
    const baseBlips = extraBlips;
    extraBlips = function () {
      const out = baseBlips.apply(this, arguments) || [];
      for (const n of npcs()) out.push({
        x: n.holder.position.x, y: n.holder.position.z,
        col: n.id === 'philip-federico' ? '#d9a45b' : '#d99aab',
        label: n.id === 'philip-federico' ? 'VM' : 'CB'
      });
      return out;
    };
  }

  function addCreditsButtons() {
    if (!document.getElementById('bayouCastCreditsButton')) {
      const enter = [...document.querySelectorAll('button')].find(b => /^enter the city$/i.test(b.textContent.trim()));
      if (enter && enter.parentElement) {
        const b = button('CAST & CREDITS', openCredits);
        b.id = 'bayouCastCreditsButton';
        enter.parentElement.appendChild(b);
      }
    }
  }
  addCreditsButtons();

  let lastTick = 0;
  function tick() {
    const now = performance.now();
    if (now - lastTick < 150) return;
    lastTick = now;
    relocate();
    addCreditsButtons();
    if (mode === 'shop' && (state !== 'shop' || !player || player.dead)) finish(false);
    if (currentAudio && !soundAllowed()) stopAudio();
    const n = mode ? null : nearest();
    prompt.style.display = n ? 'block' : 'none';
    if (n) {
      prompt.textContent = 'Y · Talk to ' + n.name + ' — ' + SHOPKEEPERS[n.id].role;
      if (!ambient.has(n.id)) {
        ambient.set(n.id, now);
      } else if (now - ambient.get(n.id) > 18000) {
        ambient.set(n.id, now);
        say(n.id, 'idle');
      }
    }
    if (mode === 'shop' && active && !idleShown && now - lastInteraction > 20000) {
      idleShown = true;
      say(active.id, 'idle');
    }
  }
  if (typeof render === 'function') {
    const baseRender = render;
    render = function () {
      tick();
      return baseRender.apply(this, arguments);
    };
  }
  addEventListener('pagehide', stopAudio);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopAudio(); });

  window.level29Shopkeepers = {
    ...core, open, close, buy, say, position, ground, registerRecording, resolveRecording,
    openCredits, closeCredits,
    get active() { return active ? active.id : null; },
    get isOpen() { return !!mode; },
    dismiss() { if (mode === 'credits') closeCredits(); else if (mode === 'shop') close(); },
    get lastLine() { return lastLine ? { ...lastLine } : null; }
  };
})();
