# Playability release check

This pass improves existing systems rather than adding more city content or higher global graphics costs. It is not a certification that every phone, building or saved game is issue-free.

## Automated gate

Use the package manager/version in `package.json`:

```sh
pnpm install --frozen-lockfile
pnpm test:playability
pnpm build
```

The focused gate exercises animation/idle ownership, character and crowd budgets, mobile overlays and safe areas, map input isolation, imported lot entry/fallback/streaming, navigation work, opening progression, source integrity and production/review parity. It is intentionally not a replacement for every domain-specific test under `tests/`.

Import tests now assert the current 10/14/18 building budgets and bounded concurrent, deduplicated loading. Original procedural boats and imported building exteriors can coexist. Do not revert those expectations to the obsolete serial-loader/original-building-disable behavior.

## On-device acceptance (requires a deployed build)

Record the exact commit, device, OS/browser, viewport, orientation, graphics preference, effective quality and a short description of the route. Use a fresh game and an existing checkpoint separately. Do not delete a player's save to troubleshoot.

### 1. Performance

In Settings / Journal, enable **SHOW / HIDE PERFORMANCE STATS**. Spend at least 30 seconds in each case: standing, walking with camera turns, driving, crowded opening/festival, entering/exiting a business, and apartment floor changes. Repeat on desktop Safari, an iPhone and an Android phone where available.

Use **DOWNLOAD PERFORMANCE REPORT** afterward. This creates a local JSON file with up to 30 measured ten-second intervals, viewport, p95/worst frame time, slow frames, effective quality/resolution, draw calls, memory counters and current building-state conflicts. It uploads nothing automatically. Paused, hidden, ad and startup intervals are excluded; activity changes start a new sample.

Compare the same route and effective quality before/after a change. Render CPU time covers the wrapped renderer, not a full CPU/GPU profiler. A lower operation count or a passing build is not proof of higher device FPS. Target the active pacing policy (30 or 60 FPS), not a universal 60 FPS claim.

### 2. Buildings and interiors

Use **CHECK BUILDING VISIBILITY** outside and inside representative bank, grocery, safehouse, hospital, apartment and showroom lots. Check the downloaded report for full/LOD duplication, procedural/fallback overlap and hidden interiors. This check inspects current loaded state only; it does not simulate travel or prove every doorway's collision is correct.

Walk through each doorway and back out; switch apartment floors; revisit after driving away. Confirm signs are mounted, models fit the collision footprint, counters/NPCs return inside, and streaming failures retain an authored fallback. Automated asset checks verify every imported placement and building LOD exists locally.

### 3. Mobile controls and HUD

Check portrait and landscape at 320×568, 390×844, 568×320, 844×390 and a tablet size, including safe-area/notched devices. Repeat in left-handed mode. Check map tap, menu, third-person toggle, joystick, run, jump, vehicle entry and nearby interactions.

Rotate or change pointer/input modes with the tutorial open. It must move between desktop placement and the mobile prompt stack without losing its listeners. Buttons should remain reachable at 44px touch height; hidden/map/modal/ad screens should not show gameplay overlays or leave held fire active. Safe-area pixels are measured on resize, not every frame.

### 4. Character presentation

Check nearby humans, infected, crowds and the animated local player. Confirm idle breathing does not lift procedural feet, chest/head motion resets while walking, authored idle clips are preserved, walking/running playback follows movement speed and touch/controller sprint selects running. Verify pause, hit reactions, death, respawn and a camera switch still work. This pass does not add full terrain IK, new scanned characters or motion-captured animations.

### 5. First five minutes

Start a fresh campaign. Keep the current story objective and gold navigation marker as the primary instruction; the automatic tutorial welcome and ambient tips should not compete with the active prologue. Manually open the optional tutorial from Settings/Pause to confirm replay still works. Follow the first real interaction, map route and boarding controls without requiring optional purchases.

### 6. Release decision

Do not call the release visually verified from unit tests alone. Run the focused gate and production build, then complete the checks above on the intended preview commit. Record failures together, fix them before increasing content density, and retain remaining platform/device gaps as explicit unverified items. Deployment/account blocks must be resolved before preview or production confirmation.
