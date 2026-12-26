'use strict';
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const DISMISS_KEY = 'level29.portraitDismissed';
  let dismissed = false;
  try { dismissed = sessionStorage.getItem(DISMISS_KEY) === '1'; } catch (_) {}

  // Create non-blocking landscape rotate prompt for mobile portrait gameplay
  const promptEl = document.createElement('aside');
  promptEl.id = 'mobileRotatePrompt';
  promptEl.setAttribute('role', 'status');
  promptEl.setAttribute('aria-live', 'polite');
  promptEl.innerHTML =
    '<div class="rot-title">Rotate Device for Landscape Play</div>' +
    '<div>Blood in the Bayou plays best in landscape. Portrait stays playable if you prefer.</div>' +
    '<div class="rot-actions">' +
      '<button type="button" id="mobileRotateLock">Lock Landscape</button>' +
      '<button type="button" id="mobileRotateDismiss">Play Portrait</button>' +
    '</div>';
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click']) {
    promptEl.addEventListener(ev, (e) => e.stopPropagation());
  }
  document.body.appendChild(promptEl);

  const lockBtn = promptEl.querySelector('#mobileRotateLock');
  const dismissBtn = promptEl.querySelector('#mobileRotateDismiss');

  lockBtn.addEventListener('click', async () => {
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen().catch(() => {});
      }
      if (screen.orientation && typeof screen.orientation.lock === 'function') {
        await screen.orientation.lock('landscape');
      }
    } catch (_) {}
    dismissed = true;
    try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch (_) {}
    syncState();
  });

  dismissBtn.addEventListener('click', () => {
    dismissed = true;
    try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch (_) {}
    syncState();
  });

  function isMenuVisible() {
    if (typeof state !== 'undefined' && state === 'menu') return true;
    const m = document.getElementById('menu');
    if (m && getComputedStyle(m).display !== 'none') return true;
    return false;
  }

  function isMobilePortrait() {
    const coarse = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      (navigator.maxTouchPoints > 0) ||
      window.innerWidth <= 760;
    return coarse && window.innerHeight > window.innerWidth && window.innerWidth <= 760;
  }

  function syncState() {
    const onMenu = isMenuVisible();
    document.body.classList.toggle('state-menu', onMenu);
    const showRotate = !onMenu && typeof state !== 'undefined' && state === 'play' && isMobilePortrait() && !dismissed;
    promptEl.classList.toggle('show', showRotate);
  }

  // Initial sync immediately so main menu never flashes gameplay HUD buttons
  syncState();
  window.addEventListener('resize', syncState, { passive: true });
  window.addEventListener('orientationchange', syncState, { passive: true });

  // Hook render & startGame if present
  if (typeof render === 'function') {
    const _baseRender = render;
    render = function () {
      syncState();
      return _baseRender.apply(this, arguments);
    };
  }
  const startBtn = document.getElementById('start');
  if (startBtn) startBtn.addEventListener('click', () => setTimeout(syncState, 50));

  // Periodic light guard during menu/state transitions
  setInterval(syncState, 500);

  window.level29MobileHudPolish = { syncState, isMenuVisible, isMobilePortrait };
})();
