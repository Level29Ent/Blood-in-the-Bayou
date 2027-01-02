'use strict';
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // Minimal full-screen HUD + Tabbed Pause / Map / Empire overlay
  const style = document.createElement('style');
  style.id = 'l29MinimalHudStyle';
  style.textContent = [
    'body.l29-play-minimal #castPhoneButton, body.l29-play-minimal #l29P3Dock, body.l29-play-minimal .l29-hud-clutter { display: none !important; }',
    'body.l29-play-minimal #mobileActionsToggle { display: block !important; position: fixed !important; top: calc(env(safe-area-inset-top, 0px) + 10px) !important; left: calc(env(safe-area-inset-left, 0px) + 114px) !important; right: auto !important; z-index: 48 !important; min-height: 36px !important; padding: 6px 12px !important; border-radius: 6px !important; background: rgba(14, 21, 26, 0.84) !important; color: #f0d796 !important; border: 1px solid rgba(212, 175, 92, 0.72) !important; font: 700 11px/1 "IBM Plex Mono", monospace !important; letter-spacing: 0.1em !important; text-transform: uppercase !important; backdrop-filter: blur(6px); }',
    '#l29TabbedOverlay { position: fixed; inset: 0; z-index: 140; display: none; align-items: center; justify-content: center; background: rgba(7, 10, 12, 0.84); backdrop-filter: blur(8px); padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left)); box-sizing: border-box; font-family: "Barlow Condensed", system-ui, sans-serif; color: #ece6d4; }',
    '#l29TabbedOverlay.open { display: flex; }',
    '.l29-tm-box { width: min(760px, 100%); max-height: 100%; display: flex; flex-direction: column; background: #10161a; border: 1px solid rgba(216, 180, 96, 0.55); border-radius: 10px; overflow: hidden; box-shadow: 0 18px 48px rgba(0, 0, 0, 0.72); }',
    '.l29-tm-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 14px; background: #151e24; border-bottom: 1px solid rgba(216, 180, 96, 0.25); }',
    '.l29-tm-tabs { display: flex; gap: 6px; flex: 1; }',
    '.l29-tm-tab { flex: 1; min-height: 40px; padding: 8px 10px; border-radius: 6px; border: 1px solid rgba(216, 180, 96, 0.35); background: #1a242b; color: #c7c1ad; font: 700 13px/1 "IBM Plex Mono", monospace; letter-spacing: 0.08em; text-transform: uppercase; cursor: pointer; }',
    '.l29-tm-tab.active { background: #d8b460; color: #0c1114; border-color: #f3d78a; }',
    '.l29-tm-close { min-height: 40px; padding: 8px 12px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.22); background: #232d33; color: #ece6d4; font: 700 11px/1 "IBM Plex Mono", monospace; letter-spacing: 0.08em; cursor: pointer; }',
    '.l29-tm-body { padding: 14px; overflow-y: auto; flex: 1; -webkit-overflow-scrolling: touch; }',
    '.l29-tm-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 10px; }',
    '.l29-tm-btn { min-height: 44px; padding: 10px 12px; border-radius: 7px; border: 1px solid rgba(216, 180, 96, 0.42); background: #18232a; color: #f2e5bf; font: 700 12px/1.2 "IBM Plex Mono", monospace; letter-spacing: 0.06em; text-transform: uppercase; cursor: pointer; text-align: left; }',
    '.l29-tm-btn.primary { background: #d8b460; color: #0d1215; border-color: #f5db92; text-align: center; }',
    '.l29-tm-btn.danger { border-color: rgba(220, 90, 90, 0.55); color: #f2a8a8; }',
    '.l29-tm-stats { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; font: 600 12px/1.3 "IBM Plex Mono", monospace; color: #d8b460; }',
    '.l29-tm-stat { background: #151f26; border: 1px solid rgba(216, 180, 96, 0.25); padding: 6px 10px; border-radius: 6px; }',
    '.l29-tm-map-wrap { display: grid; grid-template-columns: minmax(0, 1fr) 210px; gap: 12px; align-items: start; }',
    '@media (max-width: 640px) { .l29-tm-map-wrap { grid-template-columns: 1fr; } }',
    '#l29FullMapCanvas { width: 100%; height: auto; aspect-ratio: 1 / 1; max-height: 255px; object-fit: contain; background: #0b1418; border: 1px solid rgba(216, 180, 96, 0.45); border-radius: 8px; display: block; }',
    '.l29-tm-legend { display: flex; flex-direction: column; gap: 6px; font: 500 11px/1.3 "IBM Plex Mono", monospace; }',
    '.l29-tm-poi { display: flex; align-items: center; gap: 7px; padding: 6px 8px; border-radius: 5px; background: #162027; border: 1px solid rgba(255,255,255,0.08); color: #e4decb; cursor: pointer; text-align: left; }',
    '.l29-tm-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }'
  ].join('\n');
  document.head.appendChild(style);

  const overlay = document.createElement('div');
  overlay.id = 'l29TabbedOverlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Game menu');
  overlay.innerHTML =
    '<div class="l29-tm-box">' +
      '<div class="l29-tm-head">' +
        '<div class="l29-tm-tabs" role="tablist">' +
          '<button type="button" class="l29-tm-tab" data-tab="pause" role="tab">PAUSE</button>' +
          '<button type="button" class="l29-tm-tab" data-tab="map" role="tab">MAP</button>' +
          '<button type="button" class="l29-tm-tab" data-tab="empire" role="tab">EMPIRE</button>' +
        '</div>' +
        '<button type="button" class="l29-tm-close" id="l29TmClose">RESUME</button>' +
      '</div>' +
      '<div class="l29-tm-body" id="l29TmBody"></div>' +
    '</div>';
  document.body.appendChild(overlay);

  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click']) {
    overlay.addEventListener(ev, e => e.stopPropagation());
  }

  let currentTab = 'pause';
  let pausedByUs = false;
  let settingsBtn = null;

  function tagClutterButtons() {
    if (!settingsBtn) {
      for (const b of document.querySelectorAll('button')) {
        if ((b.textContent || '').trim() === 'SETTINGS / JOURNAL') {
          settingsBtn = b;
          b.classList.add('l29-hud-clutter');
          break;
        }
      }
    }
  }

  function getPOIs() {
    const pois = [];
    const seen = new Set();
    const add = (label, x, y, color) => {
      if (!Number.isFinite(x) || !Number.isFinite(y) || seen.has(label)) return;
      seen.add(label);
      pois.push({ label, x, y, color });
    };
    if (typeof city !== 'undefined' && city) {
      if (city.farm) add('Bayou Farm', city.farm.x + city.farm.w / 2, city.farm.y + city.farm.h / 2, '#7bc96f');
      if (city.zoo) add('Wildlife Zoo', city.zoo.x + city.zoo.w / 2, city.zoo.y + city.zoo.h / 2, '#59c3c3');
      for (const v of city.venues || []) {
        const name = v.name || '';
        const x = v.doorX || (v.b && v.b.x + v.b.w / 2);
        const y = v.doorY || (v.b && v.b.y + v.b.h / 2);
        if (/arsenal/i.test(name) || v.id === 'armory') add('Bayou Arsenal · Vince', x, y, '#f08050');
        else if (/bloom|flower/i.test(name)) add('Bayou Blooms · Clara', x, y, '#e895c8');
        else if (/slab|showroom/i.test(name) || v.id === 'showroom') add('Slab Motors · Bonnie', x, y, '#f0c45a');
        else if (/greenmart|grocery/i.test(name)) add('Greenmart', x, y, '#6ed48a');
        else if (/casino/i.test(name) || v.id === 'casino') add('BoomCity Casino', x, y, '#c58bff');
      }
    }
    if (typeof ronnie !== 'undefined' && ronnie) add("Ronniebaby's Estate", ronnie.x, ronnie.y, '#ffd166');
    add('Natchez Pier', 5730, 6384, '#6ab8ff');
    return pois.slice(0, 10);
  }

  function drawFullMap() {
    const cv = document.getElementById('l29FullMapCanvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.fillStyle = '#0d1a1f';
    ctx.fillRect(0, 0, W, H);
    const mw = (typeof city !== 'undefined' && city && city.width) ? city.width : 220;
    const mh = (typeof city !== 'undefined' && city && city.height) ? city.height : 220;
    const tile = (typeof TILE === 'number') ? TILE : 32;
    const worldW = mw * tile, worldH = mh * tile;

    if (typeof city !== 'undefined' && city && city.g) {
      const sx = W / mw, sy = H / mh;
      for (let ty = 0; ty < mh; ty++) {
        for (let tx = 0; tx < mw; tx++) {
          const t = city.g[ty * mw + tx];
          if (t === 1 || t === 9) ctx.fillStyle = '#3c484e';
          else if (t === 2 || t === 4) ctx.fillStyle = '#153b54';
          else if (t === 3) ctx.fillStyle = '#253137';
          else continue;
          ctx.fillRect(tx * sx, ty * sy, Math.ceil(sx), Math.ceil(sy));
        }
      }
    }

    const toPx = (wx, wy) => [
      Math.max(6, Math.min(W - 6, (wx / worldW) * W)),
      Math.max(6, Math.min(H - 6, (wy / worldH) * H))
    ];

    for (const poi of getPOIs()) {
      const [px, py] = toPx(poi.x, poi.y);
      ctx.fillStyle = poi.color;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0b1114';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    if (typeof player !== 'undefined' && player) {
      const [px, py] = toPx(player.x, player.y);
      ctx.save();
      ctx.translate(px, py);
      const yaw = (typeof view !== 'undefined' && view) ? view.yaw : 0;
      ctx.rotate(yaw);
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-5, -5);
      ctx.lineTo(-2.5, 0);
      ctx.lineTo(-5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  function renderTab(tab) {
    currentTab = tab;
    overlay.querySelectorAll('.l29-tm-tab').forEach(b => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const body = document.getElementById('l29TmBody');
    body.replaceChildren();

    if (tab === 'pause') {
      const audioBtn = document.getElementById('audio');
      const soundLabel = audioBtn ? audioBtn.textContent.trim() : 'TOGGLE AUDIO';
      const radioName = (typeof RADIO !== 'undefined' && typeof radioIdx === 'number' && RADIO[radioIdx]) ? RADIO[radioIdx][0] : 'LEVEL 29 RADIO';
      const grid = document.createElement('div');
      grid.className = 'l29-tm-grid';
      const addBtn = (text, cls, fn) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'l29-tm-btn' + (cls ? ' ' + cls : '');
        b.textContent = text;
        b.onclick = fn;
        grid.appendChild(b);
      };
      addBtn('RESUME GAME', 'primary', () => closeOverlay());
      addBtn('AUDIO: ' + soundLabel, '', () => {
        if (audioBtn) audioBtn.click();
        renderTab('pause');
      });
      addBtn('RADIO: ' + radioName, '', () => {
        if (typeof nextRadio === 'function') nextRadio();
        renderTab('pause');
      });
      addBtn('SETTINGS & CONTROLS', '', () => {
        closeOverlay();
        tagClutterButtons();
        if (settingsBtn) settingsBtn.click();
      });
      addBtn('LANTERN TOGGLE', '', () => {
        const lb = document.getElementById('l29P3LanternBtn');
        if (lb) lb.click();
      });
      addBtn('QUIT TO MAIN MENU', 'danger', () => {
        closeOverlay(true);
        if (typeof state !== 'undefined') state = 'menu';
        const menu = document.getElementById('menu');
        if (menu) menu.style.display = 'flex';
      });
      body.appendChild(grid);
      return;
    }

    if (tab === 'map') {
      const wrap = document.createElement('div');
      wrap.className = 'l29-tm-map-wrap';
      const cv = document.createElement('canvas');
      cv.id = 'l29FullMapCanvas';
      cv.width = 420;
      cv.height = 420;
      wrap.appendChild(cv);

      const leg = document.createElement('div');
      leg.className = 'l29-tm-legend';
      const hdr = document.createElement('div');
      hdr.style.cssText = 'color:#d8b460;font-weight:700;letter-spacing:.08em;margin-bottom:2px';
      hdr.textContent = 'KEY LOCATIONS (TAP FOR GPS)';
      leg.appendChild(hdr);
      for (const poi of getPOIs()) {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'l29-tm-poi';
        item.innerHTML = '<span class="l29-tm-dot" style="background:' + poi.color + '"></span><span>' + poi.label + '</span>';
        item.onclick = () => {
          if (window.level29Gps?.setTarget) window.level29Gps.setTarget(poi.x, poi.y, poi.label);
          if (typeof toast === 'function') toast('GPS SET: ' + poi.label.toUpperCase());
          closeOverlay();
        };
        leg.appendChild(item);
      }
      wrap.appendChild(leg);
      body.appendChild(wrap);
      requestAnimationFrame(drawFullMap);
      return;
    }

    // EMPIRE tab
    const stats = document.createElement('div');
    stats.className = 'l29-tm-stats';
    const curCash = typeof cash === 'number' ? '$' + Math.round(cash).toLocaleString() : '$0';
    const curDist = (typeof D !== 'undefined' && D && D.name) ? D.name : 'French Quarter';
    const curHp = (typeof player !== 'undefined' && player) ? Math.round(player.hp) + '/' + Math.round(player.maxHp || 100) : '100';
    stats.innerHTML =
      '<span class="l29-tm-stat">CASH: ' + curCash + '</span>' +
      '<span class="l29-tm-stat">DISTRICT: ' + curDist + '</span>' +
      '<span class="l29-tm-stat">HEALTH: ' + curHp + '</span>';
    body.appendChild(stats);

    const grid = document.createElement('div');
    grid.className = 'l29-tm-grid';
    const addAction = (label, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'l29-tm-btn';
      b.textContent = label;
      b.onclick = () => { closeOverlay(); fn(); };
      grid.appendChild(b);
    };
    addAction('BAYOU PHONE / SCANNER', () => { document.getElementById('castPhoneButton')?.click(); });
    addAction('SURVIVAL HUB & CRAFTING', () => { document.getElementById('l29P3HubBtn')?.click(); });
    addAction('LEVEL 29 STORE', () => { document.getElementById('storeBtn')?.click(); });
    addAction('FISHING · GPS', () => { document.getElementById('fishBtn')?.click(); });
    addAction('DAILY SPIN', () => { window.level29DailyRewards?.open?.(); });
    addAction('DAILY OBJECTIVES', () => { window.level29Retention?.openObjectives?.(); });
    addAction('JOBS & CONTRACTS', () => { document.getElementById('jobsBtn')?.click(); });
    addAction('PROPERTY / LOCKER', () => {
      for (const b of document.querySelectorAll('button')) {
        if (/PROPERTY \/ RARE LOCKER/i.test(b.textContent || '')) { b.click(); return; }
      }
    });
    body.appendChild(grid);
  }

  function openOverlay(tab) {
    if (typeof state === 'undefined' || (state !== 'play' && state !== 'pause')) return;
    if (state === 'play') {
      pausedByUs = true;
      state = 'pause';
    }
    overlay.classList.add('open');
    renderTab(tab || 'pause');
  }

  function closeOverlay(keepState) {
    overlay.classList.remove('open');
    if (!keepState && pausedByUs && typeof state !== 'undefined' && state === 'pause') {
      state = 'play';
    }
    pausedByUs = false;
  }

  overlay.querySelectorAll('.l29-tm-tab').forEach(b => {
    b.addEventListener('click', () => renderTab(b.dataset.tab));
  });
  document.getElementById('l29TmClose').addEventListener('click', () => closeOverlay());

  // Intercept #mobileActionsToggle (relabel "MENU +" -> "PAUSE")
  function hookToggleButton() {
    const t = document.getElementById('mobileActionsToggle');
    if (t && !t.dataset.l29TabbedHook) {
      t.dataset.l29TabbedHook = '1';
      t.textContent = 'PAUSE';
      t.addEventListener('click', e => {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (overlay.classList.contains('open')) closeOverlay();
        else openOverlay('pause');
      }, true);
    }
  }

  // Keyboard shortcuts: P / Escape -> Pause, Tab / M -> Map, 1/2/3 while open
  window.addEventListener('keydown', e => {
    const open = overlay.classList.contains('open');
    if (open) {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { e.preventDefault(); e.stopImmediatePropagation(); closeOverlay(); return; }
      if (e.key === '1') { renderTab('pause'); return; }
      if (e.key === '2' || e.key === 'Tab' || e.key === 'm' || e.key === 'M') { e.preventDefault(); renderTab('map'); return; }
      if (e.key === '3') { renderTab('empire'); return; }
      return;
    }
    if (typeof state !== 'undefined' && state === 'play') {
      if (e.key === 'p' || e.key === 'P') { e.preventDefault(); e.stopImmediatePropagation(); openOverlay('pause'); }
      else if (e.key === 'Tab' || e.key === 'm' || e.key === 'M') { e.preventDefault(); e.stopImmediatePropagation(); openOverlay('map'); }
    }
  }, true);

  // Sync minimal HUD body class & button hook
  setInterval(() => {
    const inPlay = typeof state !== 'undefined' && state === 'play';
    document.body.classList.toggle('l29-play-minimal', inPlay);
    if (inPlay) {
      tagClutterButtons();
      hookToggleButton();
    }
  }, 250);

  window.level29TabbedMenu = { open: openOverlay, close: closeOverlay, get isOpen() { return overlay.classList.contains('open'); } };
})();
